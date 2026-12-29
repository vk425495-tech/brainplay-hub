import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2, VolumeX, MessageCircle, Send, X } from 'lucide-react';
import { mp } from '../utils/multiplayer';
import { sfx } from '../utils/sound';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
  iceCandidatePoolSize: 4,
};

const VOICE_PROMPT_TEXT = '🎤 Turn on Voice Chat!';
const QUICK_CHATS = [VOICE_PROMPT_TEXT, '😂', '👏', '🔥', '😲', '🎉 GG!', '🎲 Roll 6!', '⚡ Jaldi!', '🙏 Nice!'];

export default function RoomCommsBar({ room, youId }) {
  const [micOn, setMicOn] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [selfSpeaking, setSelfSpeaking] = useState(false);
  const [voiceStates, setVoiceStates] = useState({}); // peerId -> { micOn, speaking }
  const [connStatus, setConnStatus] = useState('idle'); // 'idle' | 'connecting' | 'connected' | 'failed'
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState(0);
  const [toastMsg, setToastMsg] = useState(null);

  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map()); // peerId -> RTCPeerConnection
  const peerMetaRef = useRef(new Map()); // peerId -> { makingOffer, ignoreOffer, retriedIce }
  const pendingCandidatesRef = useRef(new Map()); // peerId -> RTCIceCandidateInit[]
  const audioElsRef = useRef(new Map()); // peerId -> HTMLAudioElement
  const audioCtxRef = useRef(null);
  const meterTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const chatEndRef = useRef(null);
  const chatOpenRef = useRef(false);
  const speakerOnRef = useRef(true);
  const micOnRef = useRef(false);

  useEffect(() => { chatOpenRef.current = chatOpen; }, [chatOpen]);
  useEffect(() => { speakerOnRef.current = speakerOn; }, [speakerOn]);
  useEffect(() => { micOnRef.current = micOn; }, [micOn]);

  const humanPeers = (room?.players || []).filter(
    (p) => !p.isBot && p.id !== youId && p.connected !== false
  );
  const peerKey = humanPeers.map((p) => p.id).sort().join(',');

  const tryPlayAllAudio = useCallback(() => {
    let blocked = false;
    audioElsRef.current.forEach((el) => {
      el.muted = !speakerOnRef.current;
      el.volume = 1;
      if (speakerOnRef.current && el.srcObject) {
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.then(() => {
            setAudioBlocked(false);
          }).catch((err) => {
            if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) {
              blocked = true;
              setAudioBlocked(true);
            }
          });
        }
      }
    });
    if (!blocked) {
      setAudioBlocked(false);
    }
  }, []);

  // Apply speaker mute immediately and unlock autoplay on user tap
  useEffect(() => {
    audioElsRef.current.forEach((el) => {
      el.muted = !speakerOn;
      el.volume = 1;
    });
    if (speakerOn) {
      tryPlayAllAudio();
    } else {
      setAudioBlocked(false);
    }
  }, [speakerOn, tryPlayAllAudio]);

  // Global tap unlocks mobile browser audio playback for incoming voice streams
  useEffect(() => {
    const unlock = () => {
      if (speakerOnRef.current) {
        tryPlayAllAudio();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, [tryPlayAllAudio]);

  const refreshConnStatus = useCallback(() => {
    const pcs = Array.from(peersRef.current.values());
    if (pcs.length === 0) {
      setConnStatus('idle');
      return;
    }
    let connected = 0;
    let failed = 0;
    pcs.forEach((pc) => {
      const cs = pc.connectionState;
      const is = pc.iceConnectionState;
      if (cs === 'connected' || is === 'connected' || is === 'completed') {
        connected += 1;
      } else if (cs === 'failed' || is === 'failed') {
        failed += 1;
      }
    });
    if (connected > 0) setConnStatus('connected');
    else if (failed === pcs.length) setConnStatus('failed');
    else setConnStatus('connecting');
  }, []);

  const cleanupPeer = useCallback((peerId) => {
    const pc = peersRef.current.get(peerId);
    if (pc) {
      try { pc.close(); } catch {}
      peersRef.current.delete(peerId);
    }
    peerMetaRef.current.delete(peerId);
    pendingCandidatesRef.current.delete(peerId);
    const el = audioElsRef.current.get(peerId);
    if (el) {
      el.srcObject = null;
      el.remove();
      audioElsRef.current.delete(peerId);
    }
    refreshConnStatus();
  }, [refreshConnStatus]);

  const getMeta = (peerId) => {
    let m = peerMetaRef.current.get(peerId);
    if (!m) {
      m = { makingOffer: false, ignoreOffer: false, retriedIce: false };
      peerMetaRef.current.set(peerId, m);
    }
    return m;
  };

  const attachRemoteTrack = useCallback((peerId, event) => {
    const track = event.track;
    if (!track || track.kind !== 'audio') return;

    // FIX: Chrome/Firefox often deliver event.streams = [] when using addTransceiver/replaceTrack!
    let remoteStream = event.streams && event.streams[0];
    if (!remoteStream) {
      remoteStream = new MediaStream([track]);
    }

    let el = audioElsRef.current.get(peerId);
    if (!el) {
      el = document.createElement('audio');
      el.autoplay = true;
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('data-voice-peer', peerId);
      el.style.position = 'fixed';
      el.style.width = '1px';
      el.style.height = '1px';
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
      document.body.appendChild(el);
      audioElsRef.current.set(peerId, el);
    }

    el.srcObject = remoteStream;
    el.volume = 1;
    el.muted = !speakerOnRef.current;

    if (speakerOnRef.current) {
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.then(() => {
          setAudioBlocked(false);
        }).catch(() => {
          setAudioBlocked(true);
        });
      }
    }

    track.onunmute = () => {
      if (speakerOnRef.current) {
        el.play().then(() => setAudioBlocked(false)).catch(() => setAudioBlocked(true));
      }
    };
  }, []);

  const ensurePeer = useCallback((peerId) => {
    let pc = peersRef.current.get(peerId);
    if (pc) return pc;

    pc = new RTCPeerConnection(ICE_CONFIG);
    peersRef.current.set(peerId, pc);
    const meta = getMeta(peerId);

    // Ensure bidirectional audio transceiver exists even before local mic turns ON
    const localStream = localStreamRef.current;
    const localTrack = localStream?.getAudioTracks?.()?.[0] || null;
    if (localTrack && localTrack.readyState === 'live') {
      pc.addTrack(localTrack, localStream);
    } else if (pc.addTransceiver) {
      try {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      } catch {}
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        mp.sendSignal(peerId, { type: 'candidate', candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      attachRemoteTrack(peerId, event);
    };

    pc.onnegotiationneeded = async () => {
      if (youId >= peerId) return; // Deterministic initiator for initial negotiation
      try {
        meta.makingOffer = true;
        await pc.setLocalDescription();
        mp.sendSignal(peerId, { type: 'offer', sdp: pc.localDescription });
      } catch {
        // Handled cleanly by perfect negotiation
      } finally {
        meta.makingOffer = false;
      }
    };

    const handleConnChange = () => {
      refreshConnStatus();
      if ((pc.iceConnectionState === 'failed' || pc.connectionState === 'failed') && !meta.retriedIce) {
        meta.retriedIce = true;
        try {
          if (typeof pc.restartIce === 'function') {
            pc.restartIce();
          }
          if (youId < peerId) {
            pc.createOffer({ iceRestart: true, offerToReceiveAudio: true })
              .then((offer) => pc.setLocalDescription(offer))
              .then(() => mp.sendSignal(peerId, { type: 'offer', sdp: pc.localDescription }))
              .catch(() => {});
          }
        } catch {}
      } else if (pc.iceConnectionState === 'connected' || pc.connectionState === 'connected') {
        meta.retriedIce = false;
      }
    };

    pc.onconnectionstatechange = handleConnChange;
    pc.oniceconnectionstatechange = handleConnChange;

    return pc;
  }, [youId, attachRemoteTrack, refreshConnStatus]);

  const sendOfferTo = useCallback(async (peerId, iceRestart = false) => {
    const pc = ensurePeer(peerId);
    const meta = getMeta(peerId);
    try {
      const tr = pc.getTransceivers?.().find(
        (t) => t.receiver?.track?.kind === 'audio' || t.sender?.track?.kind === 'audio'
      );
      if (tr && tr.direction !== 'sendrecv') {
        try { tr.direction = 'sendrecv'; } catch {}
      }
      if (pc.signalingState !== 'stable') return;
      meta.makingOffer = true;
      const offer = await pc.createOffer({ offerToReceiveAudio: true, iceRestart });
      await pc.setLocalDescription(offer);
      mp.sendSignal(peerId, { type: 'offer', sdp: pc.localDescription });
    } catch {
      // Non-fatal
    } finally {
      meta.makingOffer = false;
    }
  }, [ensurePeer]);

  // Set up WebRTC mesh connections when human peers join/leave
  useEffect(() => {
    if (!room?.code || !youId) return;
    if (typeof RTCPeerConnection === 'undefined') return;

    const activeIds = new Set(humanPeers.map((p) => p.id));
    Array.from(peersRef.current.keys()).forEach((id) => {
      if (!activeIds.has(id)) cleanupPeer(id);
    });

    humanPeers.forEach((peer) => {
      const isNew = !peersRef.current.has(peer.id);
      ensurePeer(peer.id);
      if (isNew && youId < peer.id) {
        sendOfferTo(peer.id);
      }
    });
    refreshConnStatus();
  }, [room?.code, youId, peerKey, ensurePeer, cleanupPeer, sendOfferTo, refreshConnStatus]);

  // Listen for WebRTC signaling (perfect negotiation), voice states, and room chat
  useEffect(() => {
    const unsub = mp.subscribe(async (msg) => {
      if (msg.type === 'webrtc_signal' && msg.from && msg.from !== youId) {
        const sig = msg.signal;
        if (!sig) return;
        const pc = ensurePeer(msg.from);
        const meta = getMeta(msg.from);
        const polite = youId > msg.from;

        try {
          if (sig.type === 'offer' && sig.sdp) {
            const offerCollision = meta.makingOffer || pc.signalingState !== 'stable';
            meta.ignoreOffer = !polite && offerCollision;
            if (meta.ignoreOffer) return;

            await pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
            const queued = pendingCandidatesRef.current.get(msg.from) || [];
            for (const c of queued) {
              await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
            pendingCandidatesRef.current.delete(msg.from);

            // Attach local audio track if mic is already live
            const localStream = localStreamRef.current;
            const localTrack = localStream?.getAudioTracks?.()?.[0];
            if (localTrack && localTrack.readyState === 'live') {
              const audioSender = pc.getSenders().find((s) => s.track?.kind === 'audio') ||
                pc.getTransceivers?.().find((t) => t.receiver?.track?.kind === 'audio')?.sender;
              if (audioSender) {
                await audioSender.replaceTrack(localTrack).catch(() => {});
              } else {
                pc.addTrack(localTrack, localStream);
              }
            }

            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            mp.sendSignal(msg.from, { type: 'answer', sdp: pc.localDescription });
          } else if (sig.type === 'answer' && sig.sdp) {
            if (pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription(new RTCSessionDescription(sig.sdp));
              const queued = pendingCandidatesRef.current.get(msg.from) || [];
              for (const c of queued) {
                await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
              }
              pendingCandidatesRef.current.delete(msg.from);
            }
          } else if (sig.type === 'candidate' && sig.candidate) {
            if (pc.remoteDescription && pc.remoteDescription.type) {
              await pc.addIceCandidate(new RTCIceCandidate(sig.candidate)).catch(() => {});
            } else {
              const list = pendingCandidatesRef.current.get(msg.from) || [];
              list.push(sig.candidate);
              pendingCandidatesRef.current.set(msg.from, list);
            }
          }
        } catch {
          // Ignore transient negotiation conflict
        }
      } else if (msg.type === 'voice_state' && msg.from) {
        setVoiceStates((prev) => ({
          ...prev,
          [msg.from]: { micOn: Boolean(msg.micOn), speaking: Boolean(msg.speaking) },
        }));
      } else if (msg.type === 'room_chat' && msg.message) {
        setMessages((prev) => [...prev.slice(-29), msg.message]);
        if (msg.message.from !== youId) {
          sfx.tap();
          if (!chatOpenRef.current) {
            setUnread((u) => u + 1);
            setToastMsg(msg.message);
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
            const isVP = String(msg.message.text || '').toLowerCase().includes('turn on voice');
            toastTimerRef.current = setTimeout(() => setToastMsg(null), isVP ? 7000 : 3200);
          }
        }
      }
    });
    return unsub;
  }, [youId, ensurePeer]);

  // Cleanup everything when leaving room
  useEffect(() => {
    return () => {
      if (meterTimerRef.current) clearInterval(meterTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      Array.from(peersRef.current.keys()).forEach((id) => cleanupPeer(id));
    };
  }, [cleanupPeer]);

  useEffect(() => {
    if (chatOpen) {
      setUnread(0);
      setToastMsg(null);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatOpen, messages.length]);

  const stopMeter = () => {
    if (meterTimerRef.current) {
      clearInterval(meterTimerRef.current);
      meterTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setSelfSpeaking(false);
  };

  const startMeter = (stream) => {
    stopMeter();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastSent = false;

      meterTimerRef.current = setInterval(() => {
        if (!micOnRef.current) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const speakingNow = avg > 14;
        setSelfSpeaking(speakingNow);
        if (speakingNow !== lastSent) {
          lastSent = speakingNow;
          mp.sendVoiceState({ micOn: true, speaking: speakingNow });
        }
      }, 220);
    } catch {
      // Optional meter
    }
  };

  const toggleMic = async () => {
    setVoiceError('');
    tryPlayAllAudio();

    if (micOn) {
      setMicOn(false);
      stopMeter();
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = false; });
      }
      mp.sendVoiceState({ micOn: false, speaking: false });
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceError('Is browser mein Mic support nahi hai. Chrome use karein.');
      return;
    }

    try {
      let stream = localStreamRef.current;
      let needsRenegotiate = false;

      if (!stream || stream.getAudioTracks().every((t) => t.readyState === 'ended')) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        localStreamRef.current = stream;
        needsRenegotiate = true;
      } else {
        stream.getAudioTracks().forEach((t) => { t.enabled = true; });
      }

      const audioTrack = stream.getAudioTracks()[0];
      audioTrack.enabled = true;

      // Make sure every peer connection carries our live audio track and renegotiates cleanly!
      for (const peer of humanPeers) {
        const pc = ensurePeer(peer.id);
        const audioTransceiver = pc.getTransceivers?.().find(
          (tr) => tr.receiver?.track?.kind === 'audio' || tr.sender?.track?.kind === 'audio'
        );
        const sender = audioTransceiver?.sender || pc.getSenders().find((s) => s.track?.kind === 'audio');

        if (sender) {
          await sender.replaceTrack(audioTrack).catch(() => {});
          if (audioTransceiver) {
            try { audioTransceiver.direction = 'sendrecv'; } catch {}
          }
        } else {
          pc.addTrack(audioTrack, stream);
        }

        if (needsRenegotiate || pc.iceConnectionState === 'failed') {
          await sendOfferTo(peer.id, pc.iceConnectionState === 'failed');
        }
      }

      setMicOn(true);
      startMeter(stream);
      mp.sendVoiceState({ micOn: true, speaking: false });
      tryPlayAllAudio();
    } catch {
      setVoiceError('Mic permission allow karein (browser address bar ke 🔒 icon se)!');
    }
  };

  const retryVoice = () => {
    setVoiceError('');
    tryPlayAllAudio();
    humanPeers.forEach((p) => {
      const pc = peersRef.current.get(p.id);
      if (pc) {
        const meta = getMeta(p.id);
        meta.retriedIce = false;
      }
      sendOfferTo(p.id, true);
    });
    setConnStatus('connecting');
  };

  const sendMessage = (text) => {
    const clean = String(text || '').trim().slice(0, 100);
    if (!clean) return;
    mp.sendChat(clean);
    setDraft('');
  };

  const activeSpeakers = humanPeers.filter((p) => voiceStates[p.id]?.speaking);
  const micUsers = humanPeers.filter((p) => voiceStates[p.id]?.micOn);

  const statusLabel = () => {
    if (activeSpeakers.length > 0) {
      return <span className="comms-live-speaker">🔊 {activeSpeakers[0].name}</span>;
    }
    if (humanPeers.length === 0) return 'Invite friend to talk';
    if (connStatus === 'connected') {
      return micUsers.length > 0
        ? `🟢 ${micUsers.length} mic on`
        : '🟢 Voice Connected';
    }
    if (connStatus === 'failed') return '⚠️ Direct blocked';
    return '🟡 Connecting…';
  };

  return (
    <div className="comms-anchor">
      {/* Unblock mobile autoplay banner if needed */}
      {audioBlocked && speakerOn && (
        <button
          type="button"
          className="comms-unlock-btn"
          onClick={tryPlayAllAudio}
        >
          🔊 Tap karke dost ki aawaz chalu karein!
        </button>
      )}

      {/* Live toast when friend chats while drawer closed */}
      {toastMsg && !chatOpen && (
        <div className={`comms-toast ${String(toastMsg.text || '').toLowerCase().includes('turn on voice') ? 'voice-prompt' : ''}`}>
          <button
            type="button"
            style={{ background: 'none', border: 'none', color: 'inherit', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', padding: 0, font: 'inherit' }}
            onClick={() => setChatOpen(true)}
          >
            <span>{toastMsg.avatar}</span>
            <strong>{toastMsg.name}:</strong>
            <span>{toastMsg.text}</span>
          </button>
          {String(toastMsg.text || '').toLowerCase().includes('turn on voice') && !micOn && (
            <button
              type="button"
              className="comms-prompt-mic-btn"
              onClick={() => {
                setToastMsg(null);
                toggleMic();
              }}
            >
              <Mic size={13} /> Turn ON
            </button>
          )}
        </div>
      )}

      {/* Voice error / retry hint */}
      {(voiceError || connStatus === 'failed') && (
        <div className="comms-error">
          <span>
            {voiceError || 'Direct voice network blocked hai (Wi-Fi try karein ya Chat use karein).'}
          </span>
          {connStatus === 'failed' && !voiceError && (
            <button type="button" className="comms-retry-link" onClick={retryVoice}>Retry</button>
          )}
          <button type="button" onClick={() => setVoiceError('')}>✕</button>
        </div>
      )}

      {/* Quick Chat Drawer */}
      {chatOpen && (
        <div className="comms-drawer">
          <div className="comms-drawer-head">
            <span>💬 Room Chat (Free)</span>
            <button type="button" className="comms-close" onClick={() => setChatOpen(false)}>
              <X size={16} />
            </button>
          </div>

          <div className="comms-messages">
            {messages.length === 0 ? (
              <div className="comms-empty">
                Quick emoji ya <strong>“Turn on Voice Chat!”</strong> bhejo! Sirf is room ke dost dekhenge.
              </div>
            ) : (
              messages.map((m) => {
                const isVoicePrompt = String(m.text || '').toLowerCase().includes('turn on voice');
                return (
                  <div
                    key={m.id}
                    className={`comms-msg ${m.from === youId ? 'mine' : ''} ${isVoicePrompt ? 'voice-prompt' : ''}`}
                  >
                    <span className="comms-msg-author">{m.avatar} {m.from === youId ? 'You' : m.name}</span>
                    <span className="comms-msg-text">{m.text}</span>
                    {isVoicePrompt && m.from !== youId && !micOn && (
                      <button
                        type="button"
                        className="comms-prompt-mic-btn"
                        style={{ marginTop: 4 }}
                        onClick={toggleMic}
                      >
                        <Mic size={12} /> Turn ON Voice Chat
                      </button>
                    )}
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="comms-quick-row">
            {QUICK_CHATS.map((q) => (
              <button
                key={q}
                type="button"
                className={`comms-quick-chip ${q === VOICE_PROMPT_TEXT ? 'voice-chip' : ''}`}
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="comms-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(draft);
            }}
          >
            <input
              type="text"
              placeholder="Short message…"
              maxLength={100}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button type="submit" disabled={!draft.trim()} aria-label="Send">
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      {/* Compact Floating Voice & Chat Bar */}
      <div className="comms-bar">
        <button
          type="button"
          className={`comms-btn ${micOn ? 'mic-on' : ''} ${selfSpeaking ? 'speaking' : ''}`}
          onClick={toggleMic}
          title={micOn ? 'Mute Mic' : 'Turn Mic ON (Free Voice Talk)'}
        >
          {micOn ? <Mic size={17} /> : <MicOff size={17} />}
          <span>{micOn ? (selfSpeaking ? 'Speaking…' : 'Mic ON') : 'Talk'}</span>
        </button>

        <button
          type="button"
          className={`comms-btn ${!speakerOn ? 'speaker-off' : ''}`}
          onClick={() => setSpeakerOn((v) => !v)}
          title={speakerOn ? 'Mute Friends' : 'Unmute Friends'}
        >
          {speakerOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>

        <button
          type="button"
          className={`comms-btn ${chatOpen ? 'active' : ''}`}
          onClick={() => setChatOpen((v) => !v)}
          title="Quick Chat & Emojis"
        >
          <MessageCircle size={17} />
          <span>Chat</span>
          {unread > 0 && <span className="comms-badge">{unread}</span>}
        </button>

        <div className="comms-status">
          {statusLabel()}
        </div>
      </div>
    </div>
  );
}
