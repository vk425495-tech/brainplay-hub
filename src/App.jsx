import React, { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from './components/Navbar';
import HomeLobby from './components/HomeLobby';
import RoomLobby from './components/RoomLobby';
import RoomCommsBar from './components/RoomCommsBar';
import LegalPage from './components/LegalPage';
import WinnerOverlay from './components/WinnerOverlay';
import StudyLudo, { createInitialLudoState } from './games/StudyLudo';
import KidsChess, { createInitialChessState } from './games/KidsChess';
import Parchi4, { createInitialParchi4State } from './games/Parchi4';
import SaapSidi, { createInitialSaapSidiState } from './games/SaapSidi';
import TicTacToe, { createInitialTicTacToeState } from './games/TicTacToe';
import Connect4, { createInitialConnect4State } from './games/Connect4';
import RPS, { createInitialRPSState } from './games/RPS';
import MemoryMatch, { createInitialMemoryState } from './games/MemoryMatch';
import DotsBoxes, { createInitialDotsBoxesState } from './games/DotsBoxes';
import Bingo, { createInitialBingoState } from './games/Bingo';
import AtlasWord, { createInitialAtlasState } from './games/AtlasWord';
import UnoCards, { createInitialUnoState } from './games/UnoCards';
import Carrom, { createInitialCarromState } from './games/Carrom';
import MiniBusiness, { createInitialBusinessState } from './games/MiniBusiness';
import { mp } from './utils/multiplayer';
import { initAdMob, showInterstitialAfterGame } from './utils/admob';
import { isMuted, toggleMute, sfx } from './utils/sound';
import { computeForfeitStandings } from './utils/standings';

const TWO_PLAYER_ONLY = new Set(['chess', 'tictactoe', 'connect4', 'rps']);

const SEAT_COLORS = ['#FF4D6D', '#10B981', '#F59E0B', '#2563EB'];
const BOT_NAMES = ['Chintu Bot', 'Gudiya Bot', 'Bunty Bot', 'Pari Bot'];
const BOT_AVATARS = ['🤖', '🐼', '🦊', '🦁'];
const HUMAN_NAMES = ['Player 1', 'Player 2', 'Player 3', 'Player 4'];
const HUMAN_AVATARS = ['🦁', '🐼', '🦊', '🦄'];

function getOrCreatePlayerId() {
  let id = sessionStorage.getItem('bp_player_id');
  if (!id) {
    id = `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    sessionStorage.setItem('bp_player_id', id);
  }
  return id;
}

function buildLocalPlayers(game, mode, profile, playerCount = 4) {
  const clamped = TWO_PLAYER_ONLY.has(game) ? 2 : Math.max(2, Math.min(4, Number(playerCount) || 4));
  const totalSeats = game === 'parchi4' ? 4 : clamped;
  const humanCount = mode === 'bot' ? 1 : clamped;
  const hostName = (profile.name || '').trim() || 'Aarav';
  const hostAvatar = profile.avatar || '😀';

  return Array.from({ length: totalSeats }, (_, idx) => {
    if (idx === 0) {
      return {
        id: `local_${idx}`,
        name: hostName,
        avatar: hostAvatar,
        color: SEAT_COLORS[idx],
        isBot: false,
        seat: idx,
      };
    }
    const isBot = idx >= humanCount;
    return {
      id: isBot ? `bot_${idx}` : `local_${idx}`,
      name: isBot ? BOT_NAMES[idx % BOT_NAMES.length] : HUMAN_NAMES[idx],
      avatar: isBot ? BOT_AVATARS[idx % BOT_AVATARS.length] : HUMAN_AVATARS[idx],
      color: SEAT_COLORS[idx],
      isBot,
      seat: idx,
    };
  });
}

function getInitialRoute() {
  const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '/privacy' || path === '/privacy-policy') return 'privacy';
  if (path === '/terms' || path === '/terms-of-service') return 'terms';
  if (path === '/about') return 'about';
  if (path === '/contact') return 'contact';
  return null;
}

export default function App() {
  const [muted, setMuted] = useState(isMuted());
  const [legalPage, setLegalPage] = useState(getInitialRoute);
  const [view, setView] = useState(() => (getInitialRoute() ? 'legal' : 'home')); // 'home' | 'lobby' | 'game' | 'legal'
  const [profile, setProfile] = useState({ name: 'Aarav', avatar: '😀' });
  const [settings] = useState({
    level: 'basic',
    subjects: [],
  });
  const [playerId] = useState(getOrCreatePlayerId);

  const [session, setSession] = useState(null); // { game, mode: 'bot'|'pass'|'online', players }
  const [room, setRoom] = useState(null);
  const [remoteState, setRemoteState] = useState(null);
  const [joinError, setJoinError] = useState('');
  const [forfeitResult, setForfeitResult] = useState(null);
  const remoteStateRef = useRef(null);
  remoteStateRef.current = remoteState;

  useEffect(() => {
    const onPop = () => {
      const route = getInitialRoute();
      if (route) {
        setLegalPage(route);
        setView('legal');
      } else {
        setLegalPage(null);
        setView('home');
      }
    };
    window.addEventListener('popstate', onPop);
    initAdMob();
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openLegalPage = useCallback((pageId) => {
    sfx.tap();
    if (room) {
      mp.leaveRoom();
      setRoom(null);
    }
    setForfeitResult(null);
    setLegalPage(pageId);
    setView('legal');
    window.history.pushState({}, '', `/${pageId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [room]);

  // Subscribe to real-time WebSocket multiplayer updates
  useEffect(() => {
    const unsub = mp.subscribe((msg) => {
      if (msg.type === 'room_joined' && msg.room) {
        setJoinError('');
        setForfeitResult(null);
        setRoom(msg.room);
        setRemoteState(msg.room.gameState || null);
        if (msg.room.status === 'playing') {
          setSession({
            game: msg.room.game,
            mode: 'online',
            players: msg.room.players,
          });
          setView('game');
        } else {
          setView('lobby');
        }
      } else if (msg.type === 'room_state' && msg.room) {
        setRoom(msg.room);
        if (msg.room.gameState) {
          setRemoteState(msg.room.gameState);
        }
        if (msg.room.status === 'playing') {
          setSession({
            game: msg.room.game,
            mode: 'online',
            players: msg.room.players,
          });
          setView('game');
        }
      } else if (msg.type === 'player_left' && msg.room) {
        // Exit the active multiplayer match & award win to highest score / lives remaining!
        const latestState = msg.room.gameState || remoteStateRef.current;
        const { winner, standings } = computeForfeitStandings(
          msg.room.game,
          msg.room.players,
          latestState
        );
        sfx.win();
        setRoom(msg.room);
        setForfeitResult({
          leftName: msg.leftPlayerName || 'Opponent',
          winner,
          standings,
          game: msg.room.game,
        });
        showInterstitialAfterGame();
        if (winner && !winner.isBot) {
          mp.saveScore({
            name: winner.name,
            avatar: winner.avatar,
            score: winner.score || 100,
            game: msg.room.game,
          });
        }
      } else if (msg.type === 'error') {
        setJoinError(msg.message || 'Could not connect to room');
      }
    });
    return unsub;
  }, []);

  const handleToggleMute = () => {
    const next = toggleMute();
    setMuted(next);
  };

  const handleStartLocal = (game, mode, playerCount = 4) => {
    sfx.tap();
    const players = buildLocalPlayers(game, mode, profile, playerCount);
    setRoom(null);
    setRemoteState(null);
    setForfeitResult(null);
    setSession({ game, mode, players });
    setView('game');
  };

  const handleCreateOnline = async (game, playerCount = 4) => {
    sfx.tap();
    setJoinError('');
    setForfeitResult(null);
    const maxPlayers = TWO_PLAYER_ONLY.has(game)
      ? 2
      : Math.max(2, Math.min(4, Number(playerCount) || 4));
    try {
      await mp.createRoom({
        game,
        playerName: (profile.name || '').trim() || 'Player 1',
        avatar: profile.avatar || '🦁',
        settings: { ...settings, maxPlayers },
        playerId,
      });
    } catch {
      setJoinError('Online server se connect nahi ho paya — thodi der baad try karein.');
    }
  };

  const handleJoinOnline = async (code) => {
    sfx.tap();
    setJoinError('');
    setForfeitResult(null);
    try {
      await mp.joinRoom({
        roomCode: code,
        playerName: (profile.name || '').trim() || 'Friend',
        avatar: profile.avatar || '🐼',
        playerId,
      });
    } catch {
      setJoinError('Online room join nahi ho paya — code check karein.');
    }
  };

  const handleExitToHome = useCallback(() => {
    sfx.tap();
    if (room) {
      mp.leaveRoom();
      setRoom(null);
    }
    setForfeitResult(null);
    setRemoteState(null);
    setSession(null);
    setLegalPage(null);
    setView('home');
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
  }, [room]);

  const handleGameFinish = useCallback((winner, score, game) => {
    showInterstitialAfterGame();
    if (!winner || winner.isBot) return;
    mp.saveScore({
      name: winner.name,
      avatar: winner.avatar,
      score,
      game,
    });
  }, []);

  const handleSyncState = useCallback((nextState) => {
    mp.sendGameState(nextState);
  }, []);

  const activeSettings = session?.mode === 'online' && room?.settings ? room.settings : settings;

  const renderGame = () => {
    if (!session) return null;
    const commonProps = {
      players: session.players,
      mode: session.mode,
      youId: playerId,
      settings: activeSettings,
      remoteState,
      onSyncState: handleSyncState,
      onGameFinish: handleGameFinish,
      onExit: handleExitToHome,
    };

    switch (session.game) {
      case 'ludo': return <StudyLudo {...commonProps} />;
      case 'chess': return <KidsChess {...commonProps} />;
      case 'parchi4': return <Parchi4 {...commonProps} />;
      case 'saapsidi': return <SaapSidi {...commonProps} />;
      case 'carrom': return <Carrom {...commonProps} />;
      case 'tictactoe': return <TicTacToe {...commonProps} />;
      case 'uno': return <UnoCards {...commonProps} />;
      case 'business': return <MiniBusiness {...commonProps} />;
      case 'atlas': return <AtlasWord {...commonProps} />;
      case 'bingo': return <Bingo {...commonProps} />;
      case 'dotsboxes': return <DotsBoxes {...commonProps} />;
      case 'memory': return <MemoryMatch {...commonProps} />;
      case 'connect4': return <Connect4 {...commonProps} />;
      case 'rps': return <RPS {...commonProps} />;
      default: return null;
    }
  };

  const createInitialStateForGame = (game, players) => {
    switch (game) {
      case 'ludo': return createInitialLudoState(players);
      case 'chess': return createInitialChessState(players);
      case 'parchi4': return createInitialParchi4State(players);
      case 'saapsidi': return createInitialSaapSidiState(players);
      case 'carrom': return createInitialCarromState(players);
      case 'tictactoe': return createInitialTicTacToeState(players);
      case 'uno': return createInitialUnoState(players);
      case 'business': return createInitialBusinessState(players);
      case 'atlas': return createInitialAtlasState(players);
      case 'bingo': return createInitialBingoState(players);
      case 'dotsboxes': return createInitialDotsBoxesState(players);
      case 'memory': return createInitialMemoryState(players);
      case 'connect4': return createInitialConnect4State(players);
      case 'rps': return createInitialRPSState(players);
      default: return createInitialLudoState(players);
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        onHome={handleExitToHome}
        muted={muted}
        onToggleMute={handleToggleMute}
        roomCode={room?.code}
        showHomeBtn={view !== 'home'}
      />

      <main style={{ flex: 1 }}>
        {view === 'home' && (
          <HomeLobby
            profile={profile}
            setProfile={setProfile}
            onStartLocal={handleStartLocal}
            onCreateOnline={handleCreateOnline}
            onJoinOnline={handleJoinOnline}
            joinError={joinError}
          />
        )}

        {view === 'lobby' && room && (
          <RoomLobby
            room={room}
            youId={playerId}
            onAddBot={() => mp.addBot()}
            onSetMaxPlayers={(cnt) => mp.setMaxPlayers(cnt)}
            onStart={() => {
              const targetCount = TWO_PLAYER_ONLY.has(room.game) ? 2 : 4;
              const paddedPlayers = [...room.players];
              if (room.game === 'parchi4') {
                while (paddedPlayers.length < targetCount) {
                  const s = paddedPlayers.length;
                  paddedPlayers.push({
                    id: `bot_${Date.now()}_${s}`,
                    name: BOT_NAMES[s % BOT_NAMES.length],
                    avatar: BOT_AVATARS[s % BOT_AVATARS.length],
                    color: SEAT_COLORS[s % 4],
                    isBot: true,
                    seat: s,
                    connected: true,
                  });
                }
              }
              mp.startGame(createInitialStateForGame(room.game, paddedPlayers));
            }}
            onLeave={handleExitToHome}
          />
        )}

        {view === 'game' && !forfeitResult && renderGame()}

        {view === 'legal' && (
          <LegalPage
            page={legalPage || 'privacy'}
            onSelectPage={openLegalPage}
            onBack={handleExitToHome}
          />
        )}
      </main>

      {forfeitResult && (
        <WinnerOverlay
          title={`${forfeitResult.winner?.name || 'Winner'} Wins!`}
          subtitle={`${forfeitResult.leftName} ne game chhod diya — zyada points / lives ke base par win!`}
          standings={forfeitResult.standings || []}
          onPlayAgain={handleExitToHome}
          onHome={handleExitToHome}
        />
      )}

      <footer className="footer-note">
        <div className="footer-links">
          <button type="button" className="footer-link" onClick={() => openLegalPage('privacy')}>
            Privacy Policy
          </button>
          <button type="button" className="footer-link" onClick={() => openLegalPage('terms')}>
            Terms of Service
          </button>
          <button type="button" className="footer-link" onClick={() => openLegalPage('about')}>
            About Us
          </button>
          <button type="button" className="footer-link" onClick={() => openLegalPage('contact')}>
            Contact
          </button>
        </div>
        <span>
          BrainPlay Hub — 14 Free Multiplayer Games with Voice Chat
        </span>
      </footer>

      {room && !forfeitResult && (view === 'lobby' || (view === 'game' && session?.mode === 'online')) && (
        <>
          <div style={{ height: 68 }} />
          <RoomCommsBar room={room} youId={playerId} />
        </>
      )}
    </div>
  );
}
