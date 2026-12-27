import { isMuted } from './sound';

const FEMALE_NAMES = new Set([
  'priya', 'diya', 'ananya', 'neha', 'pooja', 'puja', 'anjali', 'kavya', 'riya', 'siya',
  'sneha', 'shruti', 'khushi', 'pari', 'gudiya', 'rani', 'aarti', 'arti', 'sunita', 'anita',
  'meena', 'geeta', 'gita', 'seema', 'komal', 'nisha', 'nikita', 'payal', 'shreya', 'divya',
  'kajal', 'swati', 'tanvi', 'aditi', 'ishita', 'aanya', 'sara', 'zoya', 'fatima', 'ayesha',
  'heena', 'simran', 'kiran', 'radha', 'sita', 'lakshmi', 'durga', 'tanya', 'sakshi',
  'mansi', 'muskan', 'sonali', 'deepika', 'kriti', 'palak', 'pihu', 'mahi', 'vaishnavi',
  'bhavna', 'archana', 'rekha', 'usha', 'asha', 'babita', 'savita', 'lalita', 'sarita',
  'jyoti', 'preeti', 'ritu', 'nidhi', 'mehak', 'garima', 'sapna', 'sonam', 'mamta', 'poonam',
  'punam', 'chitra', 'suhani', 'aradhya', 'navya', 'sanvi', 'saanvi', 'anvi', 'kiara', 'myra',
  'inaya', 'shrishti', 'vanshika', 'nandini', 'mahima', 'pragati', 'deeksha', 'diksha',
  'aishwarya', 'madhuri', 'shilpa', 'karishma', 'alia', 'shraddha', 'rashmi', 'kalpana',
  'vandana', 'suman', 'sejal', 'krisha', 'purvi', 'yashi', 'tisha', 'ruhi', 'mira', 'meera',
  'devika', 'avani', 'shweta', 'richa', 'aparna', 'sadhna', 'kalyani', 'naina', 'isha',
  'anjana', 'kanta', 'nirmala', 'sushma', 'renu', 'alka', 'pinky', 'guddi', 'babli', 'chanda',
  'maya', 'jaya', 'vijaya', 'parul', 'payal', 'dipika', 'monika', 'sonia', 'soniya', 'reena',
  'teena', 'tina', 'kavia', 'aisha', 'mary', 'sarah', 'emily', 'anna', 'sophia', 'olivia',
]);

const MALE_NAMES = new Set([
  'aarav', 'vivaan', 'aditya', 'arjun', 'kabir', 'dev', 'ansh', 'veer', 'yash', 'aman',
  'ankit', 'amit', 'deepak', 'manish', 'vishal', 'nitin', 'suresh', 'ramesh', 'mahesh',
  'rajesh', 'dinesh', 'mukesh', 'naresh', 'ganesh', 'kunal', 'tarun', 'varun', 'arun',
  'karthik', 'kartik', 'nikhil', 'sahil', 'akash', 'vikas', 'suraj', 'pankaj', 'pradeep',
  'sandeep', 'kuldeep', 'harsh', 'gaurav', 'saurabh', 'mayank', 'mohit', 'sumit', 'punit',
  'roshan', 'sameer', 'arman', 'ayush', 'piyush', 'krish', 'parth', 'siddharth', 'ashish',
  'raj', 'shiv', 'om', 'rudra', 'rehan', 'ayaan', 'aryan', 'daksh', 'shaurya', 'atharv',
  'reyansh', 'vihan', 'pratik', 'prateek', 'tushar', 'shiva', 'krishna', 'kanha', 'rahul',
  'rohan', 'ravi', 'hari', 'rishi', 'abhi', 'bunty', 'sunny', 'vikram', 'rohit', 'vijay',
  'sanjay', 'ajay', 'lucky', 'monty', 'bobby', 'chintu', 'pappu', 'monu', 'sonu', 'golu',
  'raju', 'shyam', 'ram', 'raja', 'bhola', 'sumit', 'vipin', 'naveen', 'praveen', 'anil',
  'sunil', 'kapil', 'sachin', 'virender', 'vinod', 'manoj', 'ashok', 'alok', 'sagar',
]);

export function detectGenderFromName(rawName = '') {
  const clean = String(rawName)
    .toLowerCase()
    .replace(/\bbot\b/g, '')
    .trim()
    .split(/\s+/)[0] || '';
  if (!clean) return 'male';

  if (FEMALE_NAMES.has(clean)) return 'female';
  if (MALE_NAMES.has(clean)) return 'male';

  // Common Indian female name endings (after excluding male names above)
  if (
    clean.endsWith('ika') ||
    clean.endsWith('ita') ||
    clean.endsWith('ini') ||
    clean.endsWith('priya') ||
    clean.endsWith('devi') ||
    clean.endsWith('kumari') ||
    clean.endsWith('kaur') ||
    clean.endsWith('ben') ||
    clean.endsWith('ya') ||
    clean.endsWith('na') ||
    clean.endsWith('ti') ||
    clean.endsWith('li') ||
    clean.endsWith('si') ||
    clean.endsWith('aa')
  ) {
    return 'female';
  }
  if (clean.length >= 3 && clean.endsWith('a')) {
    return 'female';
  }
  return 'male';
}

const FEMALE_VOICE_HINTS = ['swara', 'lekha', 'kalpana', 'neerja', 'aditi', 'heera', 'kaveri', 'ananya', 'female', 'woman'];
const MALE_VOICE_HINTS = ['madhur', 'hemant', 'prabhat', 'rishi', 'male', 'man'];

let cachedVoices = [];

function loadVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const v = window.speechSynthesis.getVoices();
  if (v && v.length > 0) cachedVoices = v;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => loadVoices();
}

function pickHindiVoice(gender) {
  const voices = loadVoices();
  if (!voices.length) return { voice: null, exactGender: false };

  const hiVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('hi'));
  const inVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().includes('-in'));
  const pool = hiVoices.length ? hiVoices : inVoices.length ? inVoices : voices;

  const hints = gender === 'female' ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;
  const matched = pool.find((v) => hints.some((h) => v.name.toLowerCase().includes(h)));
  if (matched) return { voice: matched, exactGender: true };

  // If browser offers multiple Hindi voices, pick distinct fallback voice
  if (hiVoices.length >= 2) {
    return {
      voice: gender === 'female' ? hiVoices[0] : hiVoices[1],
      exactGender: false,
    };
  }

  return { voice: pool[0] || null, exactGender: false };
}

import { getApiBaseUrl } from '../config/app';

let currentAudio = null;

function fallbackSpeechSynthesis(text, resolvedGender) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const { voice, exactGender } = pickHindiVoice(resolvedGender);
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = voice?.lang || 'hi-IN';
    if (voice) utter.voice = voice;
    utter.rate = resolvedGender === 'female' ? 0.94 : 0.92;
    utter.pitch = exactGender
      ? (resolvedGender === 'female' ? 1.02 : 0.98)
      : (resolvedGender === 'female' ? 1.16 : 0.86);
    utter.volume = 1;

    setTimeout(() => {
      try {
        synth.resume();
        synth.speak(utter);
      } catch {}
    }, 60);
    return true;
  } catch {
    return false;
  }
}

export function speakHindi(text, { speakerName = '', gender = null } = {}) {
  if (isMuted()) return false;
  if (typeof window === 'undefined') return false;

  const resolvedGender = gender || detectGenderFromName(speakerName);
  stopSpeaking();

  // Primary: real cached Hindi MP3 from /api/tts (works 100% on Android APK & mobile browsers!)
  try {
    const base = getApiBaseUrl();
    const url = `${base}/api/tts?lang=hi&q=${encodeURIComponent(text)}`;
    const audio = new Audio(url);
    audio.volume = 1;
    // Slight natural tone difference without distorting clarity
    audio.playbackRate = resolvedGender === 'female' ? 1.06 : 0.96;
    if ('preservesPitch' in audio) audio.preservesPitch = false;
    currentAudio = audio;

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        fallbackSpeechSynthesis(text, resolvedGender);
      });
    }
    audio.onerror = () => {
      fallbackSpeechSynthesis(text, resolvedGender);
    };
    return true;
  } catch {
    return fallbackSpeechSynthesis(text, resolvedGender);
  }
}

export function stopSpeaking() {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.src = '';
    } catch {}
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}
