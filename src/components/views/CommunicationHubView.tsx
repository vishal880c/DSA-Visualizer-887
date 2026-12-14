import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Globe,
  PhoneCall,
  Users,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Headphones,
  BookOpen,
  Sparkles,
  Plus,
  Bot,
  Crown,
  Send,
  Volume2,
  VolumeX,
  Star,
  PhoneOff,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Play,
  Square,
  RefreshCw,
  ArrowRight,
  MessageSquare,
  Timer,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface CommunicationHubViewProps {
  onInspect?: (action: string, details: string) => void;
}

type HubTab = 'peerup' | 'gd' | 'speaking' | 'listening' | 'reading-writing';

interface LanguageOption {
  label: string;
  value: string;
  shortLabel: string;
  bcp47: string;
}

const COMFORT_LANGUAGES: LanguageOption[] = [
  { label: 'हिन्दी (Hindi)', value: 'Hindi', shortLabel: 'Hindi', bcp47: 'hi-IN' },
  { label: 'English', value: 'English', shortLabel: 'English', bcp47: 'en-US' },
  { label: 'বাংলা (Bengali)', value: 'Bengali', shortLabel: 'Bengali', bcp47: 'bn-IN' },
  { label: 'தமிழ் (Tamil)', value: 'Tamil', shortLabel: 'Tamil', bcp47: 'ta-IN' },
  { label: 'తెలుగు (Telugu)', value: 'Telugu', shortLabel: 'Telugu', bcp47: 'te-IN' },
  { label: 'मराठी (Marathi)', value: 'Marathi', shortLabel: 'Marathi', bcp47: 'mr-IN' },
  { label: 'ગુજરાતી (Gujarati)', value: 'Gujarati', shortLabel: 'Gujarati', bcp47: 'gu-IN' },
  { label: 'ಕನ್ನಡ (Kannada)', value: 'Kannada', shortLabel: 'Kannada', bcp47: 'kn-IN' },
  { label: 'മലയാളം (Malayalam)', value: 'Malayalam', shortLabel: 'Malayalam', bcp47: 'ml-IN' },
  { label: 'ਪੰਜਾਬੀ (Punjabi)', value: 'Punjabi', shortLabel: 'Punjabi', bcp47: 'pa-IN' },
];

const TARGET_LANGUAGES: LanguageOption[] = [
  { label: 'English', value: 'English', shortLabel: 'Eng', bcp47: 'en-US' },
  { label: 'Hindi', value: 'Hindi', shortLabel: 'Hindi', bcp47: 'hi-IN' },
  { label: 'Spanish', value: 'Spanish', shortLabel: 'Spa', bcp47: 'es-ES' },
  { label: 'French', value: 'French', shortLabel: 'Fra', bcp47: 'fr-FR' },
  { label: 'German', value: 'German', shortLabel: 'Ger', bcp47: 'de-DE' },
  { label: 'Japanese', value: 'Japanese', shortLabel: 'Jpn', bcp47: 'ja-JP' },
];

const DEFAULT_TOPICS = [
  'Job Interview & Self Introduction',
  'System Design Walkthrough in Simple Words',
  'Explaining Your Final-Year Project to an HR Panel',
  'Handling Salary & Relocation Negotiation',
  'Discussing Teamwork & Conflict Resolution',
  'AI Impact on Campus Placements & Entry-Level Jobs',
];

const WRITING_PROMPTS = [
  {
    id: 'wp-email',
    title: 'Follow-up Email After Technical Interview',
    prompt:
      'Write a concise 80–120 word thank-you and follow-up email to a hiring manager after completing your SDE interview round, highlighting your interest in backend systems.',
  },
  {
    id: 'wp-project',
    title: 'Explain a DSA Project Simply',
    prompt:
      'Describe a project you built (or a DSA Visualizer module) in 4–6 clear sentences for a non-technical recruiter, focusing on impact and clarity.',
  },
  {
    id: 'wp-conflict',
    title: 'Behavioral STAR Answer (Deadline Pressure)',
    prompt:
      'Write a STAR-format answer explaining a time you solved a difficult bug or delivered a project under a tight deadline.',
  },
];

interface GdRoomSummary {
  id: string;
  title: string;
  topic: string;
  maxSize: number;
  participants: { id: string; name: string; gender: 'male' | 'female' }[];
}

interface GdMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  isAi?: boolean;
  ts: number;
}

interface PeerChatMessage {
  id: string;
  senderName: string;
  isSelf: boolean;
  text: string;
  ts: number;
}

interface AiCoachTurn {
  id: string;
  role: 'user' | 'ai';
  text: string;
  correction?: {
    hasMistake: boolean;
    youSaid: string;
    betterVersion: string;
    explanationInComfortLanguage: string;
    tipInTargetLanguage: string;
  };
}

interface ListeningData {
  title: string;
  scenarioScript: string;
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanationInComfort: string;
  }[];
}

interface WritingReview {
  overallScore: number;
  clarityScore: number;
  grammarScore: number;
  vocabularyScore: number;
  correctedDraft: string;
  mistakes: {
    youWrote: string;
    betterVersion: string;
    explanationInComfort: string;
  }[];
  overallFeedbackInComfort: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export const CommunicationHubView: React.FC<CommunicationHubViewProps> = ({ onInspect }) => {
  const { user, profile } = useAuth();
  const displayName = profile?.displayName || user?.displayName || 'Student';

  const [comfortLang, setComfortLang] = useState<string>('Hindi');
  const [targetLang, setTargetLang] = useState<string>('English');
  const [vipActive, setVipActive] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<HubTab>('peerup');

  const [topics, setTopics] = useState<string[]>(DEFAULT_TOPICS);
  const [selectedTopic, setSelectedTopic] = useState<string>(DEFAULT_TOPICS[0]);
  const [customTopicInput, setCustomTopicInput] = useState<string>('');
  const [topicGenerating, setTopicGenerating] = useState<boolean>(false);
  const [generatedScenario, setGeneratedScenario] = useState<{
    prompt: string;
    starterQuestion: string;
    keyVocabulary: string[];
  } | null>(null);
  const [hubError, setHubError] = useState<string | null>(null);

  // Real WebSocket state for PeerUp+ and GD Rooms
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [clientId, setClientId] = useState<string>('');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [waitingCount, setWaitingCount] = useState<number>(0);
  const [inCallCount, setInCallCount] = useState<number>(0);
  const [gdRooms, setGdRooms] = useState<GdRoomSummary[]>([]);

  // Live Queue & Media Preferences
  const [myGender, setMyGender] = useState<'male' | 'female'>('male');
  const [partnerFilter, setPartnerFilter] = useState<'any' | 'male' | 'female'>('any');
  const [micOn, setMicOn] = useState<boolean>(true);
  const [camOn, setCamOn] = useState<boolean>(true);
  const [queueState, setQueueState] = useState<'idle' | 'queued' | 'in-call'>('idle');

  // Active 1-on-1 Peer WebRTC Call state
  const [activeCallRoomId, setActiveCallRoomId] = useState<string | null>(null);
  const [activePeer, setActivePeer] = useState<{ id: string; name: string; gender: string } | null>(null);
  const [callTopic, setCallTopic] = useState<string>(DEFAULT_TOPICS[0]);
  const [peerMediaStatus, setPeerMediaStatus] = useState<{ micOn: boolean; camOn: boolean }>({
    micOn: true,
    camOn: true,
  });
  const [peerChat, setPeerChat] = useState<PeerChatMessage[]>([]);
  const [peerChatInput, setPeerChatInput] = useState<string>('');
  const [ratingGiven, setRatingGiven] = useState<number>(0);
  const [ratingReceived, setRatingReceived] = useState<{ fromName: string; rating: number } | null>(null);
  const [callNotice, setCallNotice] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const activeCallRoomRef = useRef<string | null>(null);

  // AI 1-on-1 Coach Call state
  const [aiCallActive, setAiCallActive] = useState<boolean>(false);
  const [aiVoiceOn, setAiVoiceOn] = useState<boolean>(true);
  const [aiTurns, setAiTurns] = useState<AiCoachTurn[]>([]);
  const [aiInput, setAiInput] = useState<string>('');
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [aiListeningMic, setAiListeningMic] = useState<boolean>(false);
  const [aiScores, setAiScores] = useState({
    fluency: 76,
    grammar: 74,
    vocab: 78,
    confidence: 80,
  });
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);

  // Group Discussion Room state
  const [activeGdRoom, setActiveGdRoom] = useState<{
    roomId: string;
    title: string;
    topic: string;
    participants: { id: string; name: string; gender: string }[];
    messages: GdMessage[];
  } | null>(null);
  const [newGdTitle, setNewGdTitle] = useState<string>('');
  const [gdChatInput, setGdChatInput] = useState<string>('');
  const [gdTopicInput, setGdTopicInput] = useState<string>('');
  const [gdPanelistBusy, setGdPanelistBusy] = useState<boolean>(false);
  const [gdTimerSec, setGdTimerSec] = useState<number>(60);
  const [gdTimerRunning, setGdTimerRunning] = useState<boolean>(false);

  // Speaking Lab state
  const [drillLoading, setDrillLoading] = useState<boolean>(false);
  const [drillPrompt, setDrillPrompt] = useState<{
    comfortPrompt: string;
    idealTargetSentence: string;
    hintInComfort: string;
  }>({
    comfortPrompt: 'मैं अपने पिछले प्रोजेक्ट में बैकएंड एपीआई को तेज़ करने के लिए कैशिंग का उपयोग किया था।',
    idealTargetSentence: 'In my previous project, I used caching to speed up the backend APIs.',
    hintInComfort: 'Use "In my previous project..." + past tense "used caching to speed up...".',
  });
  const [drillAttempt, setDrillAttempt] = useState<string>('');
  const [drillFeedback, setDrillFeedback] = useState<{
    isCorrect: boolean;
    idealTargetSentence: string;
    feedbackInComfort: string;
    score: number;
  } | null>(null);
  const [drillMicActive, setDrillMicActive] = useState<boolean>(false);

  // Listening Studio state
  const [listeningData, setListeningData] = useState<ListeningData>({
    title: 'Sprint Standup & API Latency Update',
    scenarioScript:
      'Good morning everyone. Yesterday our checkout service latency spiked to 900 milliseconds during peak traffic. I profiled the database queries and noticed an unindexed lookup on the orders table. After adding a composite index and caching repeated user lookups in Redis, p95 latency dropped below 120 milliseconds. Today I will add automated load tests before our evening deployment.',
    questions: [
      {
        question: 'What caused the checkout service latency spike?',
        options: [
          'Frontend bundle size was too large',
          'An unindexed lookup on the orders table',
          'Redis server crashed overnight',
          'Too many CSS animations',
        ],
        correctIndex: 1,
        explanationInComfort:
          'Speaker ने साफ कहा कि orders table पर unindexed lookup की वजह से latency 900ms तक बढ़ गई थी।',
      },
      {
        question: 'How low did p95 latency drop after the fix?',
        options: ['Below 120 milliseconds', 'Below 500 milliseconds', 'Around 900 milliseconds', 'Exactly 250 milliseconds'],
        correctIndex: 0,
        explanationInComfort:
          'Composite index और Redis caching के बाद p95 latency 120 milliseconds से कम हो गई।',
      },
      {
        question: 'What is the speaker planning to do today?',
        options: [
          'Remove the Redis cache',
          'Add automated load tests before evening deployment',
          'Rebuild the checkout UI',
          'Switch to a different programming language',
        ],
        correctIndex: 1,
        explanationInComfort:
          'Speaker आज शाम की deployment से पहले automated load tests जोड़ने वाले हैं।',
      },
    ],
  });
  const [listeningGenerating, setListeningGenerating] = useState<boolean>(false);
  const [listeningRate, setListeningRate] = useState<number>(1);
  const [listeningPlaying, setListeningPlaying] = useState<boolean>(false);
  const [showTranscript, setShowTranscript] = useState<boolean>(false);
  const [listeningAnswers, setListeningAnswers] = useState<Record<number, number>>({});

  // Reading & Writing Lab state
  const [selectedWritingId, setSelectedWritingId] = useState<string>(WRITING_PROMPTS[0].id);
  const [writingDraft, setWritingDraft] = useState<string>('');
  const [writingBusy, setWritingBusy] = useState<boolean>(false);
  const [writingReview, setWritingReview] = useState<WritingReview | null>(null);

  const comfortMeta = useMemo(
    () => COMFORT_LANGUAGES.find((l) => l.value === comfortLang) ?? COMFORT_LANGUAGES[0],
    [comfortLang],
  );
  const targetMeta = useMemo(
    () => TARGET_LANGUAGES.find((l) => l.value === targetLang) ?? TARGET_LANGUAGES[0],
    [targetLang],
  );

  const speakText = useCallback(
    (text: string, langTag = targetMeta.bcp47, rate = 1) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = langTag;
      utter.rate = rate;
      utter.onend = () => setListeningPlaying(false);
      utter.onerror = () => setListeningPlaying(false);
      window.speechSynthesis.speak(utter);
    },
    [targetMeta.bcp47],
  );

  const cleanupPeerMedia = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  }, []);

  const setupWebRtcPeer = useCallback(
    async (roomId: string, initiator: boolean) => {
      cleanupPeerMedia();
      let stream: MediaStream | null = null;
      try {
        if (navigator.mediaDevices?.getUserMedia && (micOn || camOn)) {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: micOn,
            video: camOn,
          });
          localStreamRef.current = stream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
        }
      } catch {
        setCallNotice('Microphone/camera permission unavailable — continuing with live text chat & signaling.');
      }

      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
      });
      pcRef.current = pc;

      if (stream) {
        for (const track of stream.getTracks()) {
          pc.addTrack(track, stream);
        }
      }

      pc.ontrack = (event) => {
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'webrtc:ice',
              roomId,
              candidate: event.candidate,
            }),
          );
        }
      };

      if (initiator) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          wsRef.current?.send(
            JSON.stringify({
              type: 'webrtc:offer',
              roomId,
              sdp: offer,
            }),
          );
        } catch {
          // ignore offer failure when no media
        }
      }
    },
    [camOn, cleanupPeerMedia, micOn],
  );

  // Connect real WebSocket to /ws/peerup
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/peerup`;
    let disposed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'profile:update',
            name: displayName,
            gender: myGender,
            partnerFilter: vipActive ? partnerFilter : 'any',
            comfortLanguage: comfortLang,
            targetLanguage: targetLang,
            topic: selectedTopic,
          }),
        );
      };

      ws.onmessage = async (evt) => {
        try {
          const msg = JSON.parse(String(evt.data));
          switch (msg.type) {
            case 'welcome':
              setClientId(String(msg.clientId || ''));
              break;
            case 'stats':
              setOnlineCount(Number(msg.onlineCount) || 0);
              setWaitingCount(Number(msg.waitingCount) || 0);
              setInCallCount(Number(msg.inCallCount) || 0);
              if (Array.isArray(msg.gdRooms)) setGdRooms(msg.gdRooms);
              break;
            case 'call:matched':
              setQueueState('in-call');
              setActiveCallRoomId(msg.roomId);
              activeCallRoomRef.current = msg.roomId;
              setActivePeer(msg.peer);
              setCallTopic(msg.topic || selectedTopic);
              setPeerChat([]);
              setRatingGiven(0);
              setRatingReceived(null);
              setCallNotice(`Connected with ${msg.peer?.name || 'live student'}!`);
              await setupWebRtcPeer(msg.roomId, Boolean(msg.initiator));
              break;
            case 'webrtc:offer':
              if (pcRef.current && msg.sdp) {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
                const answer = await pcRef.current.createAnswer();
                await pcRef.current.setLocalDescription(answer);
                ws.send(JSON.stringify({ type: 'webrtc:answer', roomId: msg.roomId, sdp: answer }));
              }
              break;
            case 'webrtc:answer':
              if (pcRef.current && msg.sdp) {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.sdp));
              }
              break;
            case 'webrtc:ice':
              if (pcRef.current && msg.candidate) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
              }
              break;
            case 'room:chat':
              setPeerChat((prev) => [
                ...prev,
                {
                  id: `${msg.ts}-${Math.random()}`,
                  senderName: msg.senderName || 'Partner',
                  isSelf: false,
                  text: msg.text,
                  ts: msg.ts || Date.now(),
                },
              ]);
              break;
            case 'room:topic':
              if (msg.topic) setCallTopic(msg.topic);
              break;
            case 'room:media-state':
              setPeerMediaStatus({ micOn: Boolean(msg.micOn), camOn: Boolean(msg.camOn) });
              break;
            case 'room:rating':
              setRatingReceived({ fromName: msg.fromName || 'Partner', rating: Number(msg.rating) || 5 });
              break;
            case 'call:ended':
              cleanupPeerMedia();
              setQueueState('idle');
              setActiveCallRoomId(null);
              activeCallRoomRef.current = null;
              setActivePeer(null);
              setCallNotice(msg.reason || 'Call ended.');
              break;
            case 'gd:state':
              setActiveGdRoom({
                roomId: msg.roomId,
                title: msg.title,
                topic: msg.topic,
                participants: msg.participants || [],
                messages: msg.messages || [],
              });
              break;
            case 'gd:chat':
              setActiveGdRoom((prev) =>
                prev && prev.roomId === msg.roomId
                  ? { ...prev, messages: [...prev.messages, msg.entry] }
                  : prev,
              );
              break;
            case 'gd:topic':
              setActiveGdRoom((prev) =>
                prev && prev.roomId === msg.roomId ? { ...prev, topic: msg.topic } : prev,
              );
              break;
            case 'gd:error':
              setHubError(msg.message || 'Room action failed.');
              break;
            default:
              break;
          }
        } catch {
          // ignore invalid frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      cleanupPeerMedia();
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync profile preferences to WebSocket server
  useEffect(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'profile:update',
          name: displayName,
          gender: myGender,
          partnerFilter: vipActive ? partnerFilter : 'any',
          comfortLanguage: comfortLang,
          targetLanguage: targetLang,
          topic: selectedTopic,
        }),
      );
    }
  }, [displayName, myGender, vipActive, partnerFilter, comfortLang, targetLang, selectedTopic]);

  // GD Speaking countdown timer
  useEffect(() => {
    if (!gdTimerRunning) return;
    const id = window.setInterval(() => {
      setGdTimerSec((s) => {
        if (s <= 1) {
          setGdTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [gdTimerRunning]);

  const callCommApi = useCallback(async (body: Record<string, unknown>) => {
    setHubError(null);
    const res = await fetch('/api/ai/communication', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'AI service request failed.');
    }
    return data;
  }, []);

  const handleAddCustomTopic = () => {
    const clean = customTopicInput.trim();
    if (!clean) return;
    if (!topics.includes(clean)) {
      setTopics((prev) => [clean, ...prev]);
    }
    setSelectedTopic(clean);
    setCustomTopicInput('');
    if (activeCallRoomId && wsRef.current?.readyState === WebSocket.OPEN) {
      setCallTopic(clean);
      wsRef.current.send(JSON.stringify({ type: 'room:topic', roomId: activeCallRoomId, topic: clean }));
    }
    onInspect?.('Custom Topic', `Added communication topic: ${clean}`);
  };

  const handleAutoGenerateTopic = async () => {
    setTopicGenerating(true);
    try {
      const data = await callCommApi({
        mode: 'generate-topic',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: selectedTopic,
      });
      if (data.topic) {
        setTopics((prev) => (prev.includes(data.topic) ? prev : [data.topic, ...prev]));
        setSelectedTopic(data.topic);
        setGeneratedScenario({
          prompt: data.prompt || '',
          starterQuestion: data.starterQuestion || '',
          keyVocabulary: Array.isArray(data.keyVocabulary) ? data.keyVocabulary : [],
        });
        onInspect?.('AI Generate Topic', data.topic);
      }
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Unable to generate topic.');
    } finally {
      setTopicGenerating(false);
    }
  };

  const handleJoinOrLeaveQueue = () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setHubError('Connecting to live WebSocket server — please retry in a moment.');
      return;
    }
    setCallNotice(null);
    if (queueState === 'queued') {
      wsRef.current.send(JSON.stringify({ type: 'queue:leave' }));
      setQueueState('idle');
    } else {
      wsRef.current.send(
        JSON.stringify({
          type: 'queue:join',
          name: displayName,
          gender: myGender,
          partnerFilter: vipActive ? partnerFilter : 'any',
          topic: selectedTopic,
        }),
      );
      setQueueState('queued');
      onInspect?.('Join PeerUp Queue', `Filter: ${vipActive ? partnerFilter : 'any'}`);
    }
  };

  const handleToggleMic = () => {
    const next = !micOn;
    setMicOn(next);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = next;
      }
    }
    if (activeCallRoomId && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'room:media-state', roomId: activeCallRoomId, micOn: next, camOn }),
      );
    }
  };

  const handleToggleCam = () => {
    const next = !camOn;
    setCamOn(next);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getVideoTracks()) {
        track.enabled = next;
      }
    }
    if (activeCallRoomId && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({ type: 'room:media-state', roomId: activeCallRoomId, micOn, camOn: next }),
      );
    }
  };

  const handleEndPeerCall = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:leave', roomId: activeCallRoomId }));
    }
    cleanupPeerMedia();
    setQueueState('idle');
    setActiveCallRoomId(null);
    activeCallRoomRef.current = null;
    setActivePeer(null);
  };

  const handleSendPeerChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = peerChatInput.trim();
    if (!clean || !activeCallRoomId || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'room:chat', roomId: activeCallRoomId, text: clean }));
    setPeerChat((prev) => [
      ...prev,
      { id: `${Date.now()}`, senderName: displayName, isSelf: true, text: clean, ts: Date.now() },
    ]);
    setPeerChatInput('');
  };

  const handleRatePeer = (stars: number) => {
    setRatingGiven(stars);
    if (activeCallRoomId && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:rating', roomId: activeCallRoomId, rating: stars }));
    }
  };

  // Start AI 1-on-1 Coach Call
  const handleStartAiCall = () => {
    setActiveTab('peerup');
    setAiCallActive(true);
    const opener =
      generatedScenario?.starterQuestion ||
      `Hi ${displayName}! Let's practice "${selectedTopic}" in ${targetLang}. Whenever you make a small mistake, I will explain in ${comfortLang}. Ready? Tell me about yourself or your perspective on this topic!`;
    setAiTurns([
      {
        id: 'ai-init',
        role: 'ai',
        text: opener,
      },
    ]);
    if (aiVoiceOn) {
      speakText(opener, targetMeta.bcp47);
    }
    onInspect?.('Start AI Speaking Call', `${comfortLang} -> ${targetLang}: ${selectedTopic}`);
  };

  const handleSendAiTurn = async (overrideText?: string) => {
    const clean = (overrideText ?? aiInput).trim();
    if (!clean || aiThinking) return;
    if (!overrideText) setAiInput('');

    const userMsg: AiCoachTurn = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const nextHistory = [...aiTurns, userMsg];
    setAiTurns(nextHistory);
    setAiThinking(true);

    try {
      const data = await callCommApi({
        mode: 'coach-turn',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: selectedTopic,
        userText: clean,
        history: nextHistory.map((t) => ({ role: t.role, text: t.text })),
      });

      const aiMsg: AiCoachTurn = {
        id: `a-${Date.now()}`,
        role: 'ai',
        text: data.partnerReply || 'Great point! Can you elaborate a little more?',
        correction: {
          hasMistake: Boolean(data.hasMistake),
          youSaid: data.youSaid || clean,
          betterVersion: data.betterVersion || clean,
          explanationInComfortLanguage: data.explanationInComfortLanguage || '',
          tipInTargetLanguage: data.tipInTargetLanguage || '',
        },
      };

      setAiTurns((prev) => [...prev, aiMsg]);
      setAiScores({
        fluency: Number(data.fluencyScore) || 78,
        grammar: Number(data.grammarScore) || 76,
        vocab: Number(data.vocabScore) || 79,
        confidence: Number(data.confidenceScore) || 82,
      });

      if (aiVoiceOn) {
        speakText(aiMsg.text, targetMeta.bcp47);
      }
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'AI Coach turn failed.');
    } finally {
      setAiThinking(false);
    }
  };

  const startMicDictation = (onTranscript: (text: string) => void, setFlag: (b: boolean) => void) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setHubError('Speech recognition is not supported in this browser; please type your response.');
      return;
    }
    if (speechRecRef.current) {
      speechRecRef.current.stop();
      speechRecRef.current = null;
      setFlag(false);
      return;
    }
    const rec = new Ctor();
    rec.lang = targetMeta.bcp47;
    rec.interimResults = false;
    rec.continuous = false;
    setFlag(true);
    rec.onresult = (event) => {
      const text = event.results[0]?.[0]?.transcript || '';
      if (text) onTranscript(text);
    };
    rec.onerror = () => {
      setFlag(false);
      speechRecRef.current = null;
    };
    rec.onend = () => {
      setFlag(false);
      speechRecRef.current = null;
    };
    speechRecRef.current = rec;
    rec.start();
  };

  // GD Room Handlers
  const handleJoinGdRoom = (roomId: string) => {
    wsRef.current?.send(JSON.stringify({ type: 'gd:join', roomId }));
    onInspect?.('Join GD Room', roomId);
  };

  const handleCreateGdRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newGdTitle.trim();
    if (!title) return;
    wsRef.current?.send(JSON.stringify({ type: 'gd:create', title, topic: selectedTopic }));
    setNewGdTitle('');
  };

  const handleSendGdChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = gdChatInput.trim();
    if (!text || !activeGdRoom) return;
    wsRef.current?.send(JSON.stringify({ type: 'gd:chat', text }));
    setGdChatInput('');
  };

  const handleInviteGdPanelist = async () => {
    if (!activeGdRoom || gdPanelistBusy) return;
    setGdPanelistBusy(true);
    try {
      const lastMsg = activeGdRoom.messages[activeGdRoom.messages.length - 1]?.text || '';
      const data = await callCommApi({
        mode: 'gd-panelist',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: activeGdRoom.topic,
        userText: lastMsg || 'Please open this Group Discussion with a balanced perspective.',
        history: activeGdRoom.messages.map((m) => ({ sender: m.senderName, text: m.text })),
      });
      wsRef.current?.send(
        JSON.stringify({
          type: 'gd:chat',
          isAi: true,
          senderName: data.speakerName || 'AI Panelist',
          text: `${data.messageInTarget}\n💡 Tip (${comfortMeta.shortLabel}): ${data.coachTipInComfort}`,
        }),
      );
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Unable to invite AI Panelist.');
    } finally {
      setGdPanelistBusy(false);
    }
  };

  // Speaking Lab Handlers
  const handleGenerateSpeakingDrill = async () => {
    setDrillLoading(true);
    setDrillFeedback(null);
    setDrillAttempt('');
    try {
      const data = await callCommApi({
        mode: 'speaking-drill',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: selectedTopic,
      });
      setDrillPrompt({
        comfortPrompt: data.comfortPrompt || '',
        idealTargetSentence: data.idealTargetSentence || '',
        hintInComfort: data.hintInComfort || '',
      });
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Unable to generate drill.');
    } finally {
      setDrillLoading(false);
    }
  };

  const handleEvaluateSpeakingDrill = async () => {
    if (!drillAttempt.trim() || drillLoading) return;
    setDrillLoading(true);
    try {
      const data = await callCommApi({
        mode: 'speaking-drill',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: selectedTopic,
        promptContext: drillPrompt.comfortPrompt,
        userText: drillAttempt.trim(),
      });
      setDrillFeedback({
        isCorrect: Boolean(data.isCorrect),
        idealTargetSentence: data.idealTargetSentence || drillPrompt.idealTargetSentence,
        feedbackInComfort: data.feedbackInComfort || '',
        score: Number(data.score) || 75,
      });
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setDrillLoading(false);
    }
  };

  // Listening Studio Handlers
  const handleGenerateListening = async () => {
    setListeningGenerating(true);
    setListeningAnswers({});
    setShowTranscript(false);
    window.speechSynthesis?.cancel();
    setListeningPlaying(false);
    try {
      const data = await callCommApi({
        mode: 'listening-generate',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: selectedTopic,
      });
      if (data.scenarioScript && Array.isArray(data.questions)) {
        setListeningData(data);
      }
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Unable to generate listening audio.');
    } finally {
      setListeningGenerating(false);
    }
  };

  // Reading & Writing Lab Handler
  const activeWritingPrompt = useMemo(
    () => WRITING_PROMPTS.find((w) => w.id === selectedWritingId) ?? WRITING_PROMPTS[0],
    [selectedWritingId],
  );

  const handleAnalyzeWriting = async () => {
    if (!writingDraft.trim() || writingBusy) return;
    setWritingBusy(true);
    try {
      const data = await callCommApi({
        mode: 'writing-review',
        comfortLanguage: comfortLang,
        targetLanguage: targetLang,
        topic: activeWritingPrompt.title,
        promptContext: activeWritingPrompt.prompt,
        userText: writingDraft.trim(),
      });
      setWritingReview(data);
      onInspect?.('Writing Review', `${activeWritingPrompt.title} (${targetLang})`);
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'Writing review failed.');
    } finally {
      setWritingBusy(false);
    }
  };

  const TABS: { id: HubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'peerup', label: '1-on-1 Live Call (PeerUp+)', icon: PhoneCall },
    { id: 'gd', label: 'Group Discussion (1v1, 4–10 Room & AI)', icon: Users },
    { id: 'speaking', label: `Speaking & ${comfortMeta.shortLabel}→${targetMeta.shortLabel} Lab`, icon: Mic },
    { id: 'listening', label: 'Listening Studio', icon: Headphones },
    { id: 'reading-writing', label: 'Reading & Writing Lab', icon: BookOpen },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 space-y-5 sm:space-y-6 max-w-7xl mx-auto w-full">
      {/* HERO & MULTILINGUAL CONTROLS */}
      <section className="rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5 sm:space-y-6 shadow-sm">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-cyan-600 dark:text-cyan-400">
              <Globe className="w-4 h-4" />
              <span>PeerUp+ Multilingual Communication & Placement Studio · 1-on-1 Live Student & AI Coaching</span>
            </p>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-mono ${
                wsConnected ? 'text-emerald-500' : 'text-amber-500'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              {wsConnected ? `Live Signaling (${onlineCount} Online)` : 'Reconnecting Live Socket...'}
            </span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-4xl text-slate-900 dark:text-white tracking-tight">
            Communication & Language Mastery Hub
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-4xl leading-relaxed">
            Connect 1-on-1 with live students or AI partners, participate in Group Discussions, and master Reading, Writing, Speaking, and Listening with instant{' '}
            <span className="font-semibold text-amber-500 dark:text-amber-400">
              “Aapka ye nahin, ye hoga”
            </span>{' '}
            coaching in your comfort language.
          </p>
        </div>

        {/* Language & VIP Gender Filter Bar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-3.5 sm:p-4 flex flex-wrap items-end gap-3 sm:gap-4">
          <div className="w-full sm:w-auto sm:min-w-[200px] min-w-0 sm:flex-initial">
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Explain Mistakes In (Comfort Language)
            </label>
            <select
              value={comfortLang}
              onChange={(e) => setComfortLang(e.target.value)}
              className="w-full max-w-full min-w-0 px-3 py-2 rounded-lg text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            >
              {COMFORT_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <ArrowRight className="w-4 h-4 text-cyan-500 hidden sm:block mb-2.5 shrink-0" />

          <div className="w-full sm:w-auto sm:min-w-[170px] min-w-0 sm:flex-initial">
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Language You Want to Master
            </label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full max-w-full min-w-0 px-3 py-2 rounded-lg text-sm border border-cyan-500/40 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white focus:outline-none focus:border-cyan-400"
            >
              {TARGET_LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-auto flex-1 min-w-0 sm:min-w-[220px]">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              VIP Gender Filter Pass
            </span>
            <button
              type="button"
              onClick={() => setVipActive((v) => !v)}
              className={`w-full sm:w-auto inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                vipActive
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Crown className="w-4 h-4 shrink-0" />
              <span className="truncate">{vipActive ? 'VIP Active (Gender Filter Unlocked)' : 'VIP Standard (Click to Unlock Filter)'}</span>
            </button>
          </div>
        </div>

        {/* Horizontal 5-Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500 to-sky-500 border-cyan-400 text-slate-950 shadow-[0_0_20px_-6px_rgba(6,182,212,0.75)]'
                    : 'bg-slate-100 dark:bg-[#0b1224] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500/40'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Custom Topic or AI Auto-Generator Strip */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091022] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl border border-cyan-500/30 bg-cyan-500/10 flex items-center justify-center text-cyan-500 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Custom Topic or AI Auto-Generator
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold border border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                  LIVE CALL
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Add your own topic for live call or let AI generate a fresh scenario in {targetLang}. Active:{' '}
                <span className="font-semibold text-cyan-600 dark:text-cyan-400">{selectedTopic}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={customTopicInput}
              onChange={(e) => setCustomTopicInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddCustomTopic();
              }}
              placeholder="e.g., Mock System Design"
              className="px-3 py-2 rounded-lg text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 w-full sm:w-auto min-w-0 sm:min-w-[200px] flex-1 sm:flex-initial"
            />
            <button
              type="button"
              onClick={handleAddCustomTopic}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add My Topic</span>
            </button>
            <button
              type="button"
              onClick={handleAutoGenerateTopic}
              disabled={topicGenerating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {topicGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Auto-Generate New Topic</span>
            </button>
          </div>
        </div>

        {generatedScenario && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2 text-xs sm:text-sm">
            <div className="font-semibold text-emerald-600 dark:text-emerald-300">
              AI Generated Scenario: {selectedTopic}
            </div>
            <p className="text-slate-700 dark:text-slate-300">{generatedScenario.prompt}</p>
            <p className="text-slate-600 dark:text-slate-400 italic">
              Starter Question: “{generatedScenario.starterQuestion}”
            </p>
            {generatedScenario.keyVocabulary.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {generatedScenario.keyVocabulary.map((vocab, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-emerald-500/25 text-xs text-slate-700 dark:text-slate-200"
                  >
                    {vocab}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {hubError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-600 dark:text-rose-300 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {hubError}
            </span>
            <button type="button" onClick={() => setHubError(null)} className="underline text-xs cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
      </section>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* TAB 1: 1-ON-1 LIVE CALL (PEERUP+) */}
          {activeTab === 'peerup' && (
        <div className="space-y-6">
          {/* Active WebRTC Call Room (shown when paired with a real live student!) */}
          {queueState === 'in-call' && activePeer && (
            <section className="rounded-2xl border border-cyan-500/50 bg-white dark:bg-[#081126] p-4 sm:p-6 space-y-5 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-500 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    LIVE 1-ON-1 WEBRTC CALL · ROOM {activeCallRoomId}
                  </span>
                  <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white mt-0.5">
                    Connected with {activePeer.name} ({activePeer.gender})
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shared Topic: <strong className="text-cyan-500">{callTopic}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      micOn
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                    <span>{micOn ? 'Mic On' : 'Mic Muted'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleCam}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                      camOn
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-400'
                        : 'border-slate-600 bg-slate-800 text-slate-300'
                    }`}
                  >
                    {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                    <span>{camOn ? 'Camera On' : 'Camera Paused'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEndPeerCall}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>End Call</span>
                  </button>
                </div>
              </div>

              {callNotice && (
                <p className="text-xs text-cyan-500 bg-cyan-500/10 border border-cyan-500/25 px-3 py-2 rounded-lg">
                  {callNotice}
                </p>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Video feeds */}
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden aspect-video relative flex items-center justify-center">
                    <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[11px] text-white">
                      You ({displayName}) · {micOn ? 'Mic On' : 'Muted'}
                    </span>
                  </div>
                  <div className="rounded-xl border border-cyan-500/30 bg-slate-950 overflow-hidden aspect-video relative flex items-center justify-center">
                    <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[11px] text-cyan-300">
                      {activePeer.name} · {peerMediaStatus.micOn ? 'Mic On' : 'Muted'} · {peerMediaStatus.camOn ? 'Cam On' : 'Cam Off'}
                    </span>
                  </div>
                </div>

                {/* Real-time chat + mutual peer rating */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-3.5 flex flex-col justify-between gap-3 max-h-80">
                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {peerChat.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        Say hello to {activePeer.name}! Chat messages & topic changes sync live.
                      </p>
                    ) : (
                      peerChat.map((m) => (
                        <div
                          key={m.id}
                          className={`p-2 rounded-lg text-xs ${
                            m.isSelf
                              ? 'bg-cyan-500/15 text-slate-900 dark:text-cyan-100 ml-3 sm:ml-6'
                              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 mr-3 sm:mr-6'
                          }`}
                        >
                          <span className="font-semibold block text-[10px] opacity-70">{m.senderName}</span>
                          {m.text}
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendPeerChat} className="flex gap-2">
                    <input
                      type="text"
                      value={peerChatInput}
                      onChange={(e) => setPeerChatInput(e.target.value)}
                      placeholder="Send live message..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-cyan-500 text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">Rate Partner:</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleRatePeer(s)}
                          className="cursor-pointer"
                          aria-label={`Rate ${s} stars`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              s <= ratingGiven ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  {ratingReceived && (
                    <p className="text-[11px] text-amber-400">
                      {ratingReceived.fromName} rated you {ratingReceived.rating}/5 ★
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* CARD 1: 1-on-1 Live Student Auto-Match Queue */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                <Users className="w-4 h-4" />
                <span>100% Real Online Students · Auto-Match Queue</span>
              </div>
              <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                {onlineCount} Online · {waitingCount} In Queue
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white flex items-center gap-2.5">
                <Users className="w-6 h-6 text-cyan-500 shrink-0" />
                <span>1-on-1 Live Student Auto-Match Queue</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
                Connect with real online students exclusively via the live Auto-Match Queue. Enjoy two-way WebRTC voice & video (with manual Mic mute/unmute and Camera open/pause controls), real-time chat, shared GD topics, and mutual peer ratings.
              </p>
            </div>

            {/* 3 Telemetry Counters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 text-center">
                <div className="inline-flex items-center gap-2 text-2xl font-mono font-bold text-emerald-500 tabular-nums">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  {onlineCount}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Online Students</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 text-center">
                <div className="text-2xl font-mono font-bold text-amber-500 tabular-nums">{waitingCount}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Waiting in Queue</div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 text-center">
                <div className="text-2xl font-mono font-bold text-sky-500 tabular-nums">{inCallCount}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">In Active Call</div>
              </div>
            </div>

            {/* Gender Profile, VIP Filter & Manual Mic/Camera */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                    Your Gender Profile
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['male', 'female'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setMyGender(g)}
                        className={`py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                          myGender === g
                            ? 'border-cyan-500 bg-cyan-500/12 text-cyan-600 dark:text-cyan-300'
                            : 'border-slate-300 dark:border-slate-800 bg-white dark:bg-[#070d1d] text-slate-600 dark:text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {g === 'male' ? 'Male' : 'Female'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Crown className="w-3.5 h-3.5 text-amber-400" />
                    <span>Partner Gender Filter (VIP)</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['any', 'female', 'male'] as const).map((f) => {
                      const disabled = !vipActive && f !== 'any';
                      const active = (vipActive ? partnerFilter : 'any') === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          disabled={disabled}
                          onClick={() => setPartnerFilter(f)}
                          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            active
                              ? 'border-amber-500/70 bg-amber-500/12 text-amber-600 dark:text-amber-300'
                              : 'border-slate-300 dark:border-slate-800 bg-white dark:bg-[#070d1d] text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {f === 'any' ? 'Any Student' : f === 'female' ? 'Female' : 'Male'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Manual Mic & Camera (can also pause/mute anytime during call):
                </span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      micOn
                        ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                        : 'border-rose-500/50 bg-rose-500/12 text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                    <span>{micOn ? 'Mic On' : 'Mic Off'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleCam}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      camOn
                        ? 'border-cyan-500/50 bg-cyan-500/12 text-cyan-600 dark:text-cyan-300'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {camOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                    <span>{camOn ? 'Camera On' : 'Camera Off'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Honest Fallback Notice when 0 other peers */}
            {onlineCount <= 1 && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Bot className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      No other student is online right now:
                    </strong>{' '}
                    You can practice 1-on-1 with AI Coach immediately or join the live queue!
                  </span>
                </p>
                <button
                  type="button"
                  onClick={handleStartAiCall}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Call with AI Now</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleJoinOrLeaveQueue}
              disabled={queueState === 'in-call'}
              className={`w-full py-3.5 px-6 rounded-xl text-sm sm:text-base font-bold transition-all cursor-pointer flex items-center justify-center gap-2.5 ${
                queueState === 'queued'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 shadow-[0_0_24px_-6px_rgba(6,182,212,0.75)]'
              } disabled:opacity-50`}
            >
              {queueState === 'queued' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Searching Real Students in Queue... (Click to Leave Queue)</span>
                </>
              ) : (
                <>
                  <PhoneCall className="w-4 h-4" />
                  <span>Join Live Auto-Match Queue</span>
                </>
              )}
            </button>
          </section>

          {/* CARD 2: Dedicated AI Voice & Mistake Coach */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Dedicated AI Voice & Mistake Coach
              </span>
              <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                Instant 24/7 Availability
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white flex items-center gap-2.5">
                <Bot className="w-6 h-6 text-emerald-400 shrink-0" />
                <span>Talk 1-on-1 with AI Speaking Coach</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
                Practice any scenario in <strong className="text-slate-900 dark:text-white">{targetLang}</strong> with a dedicated AI call partner. Whenever you make a grammar or speaking error, your coach explains in{' '}
                <strong className="text-slate-900 dark:text-white">{comfortMeta.shortLabel}</strong>:{' '}
                <em className="text-amber-500 dark:text-amber-300">“Aapka ye nahin, ye hoga”</em>.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Select or Auto-Generate Conversation Topic
                </span>
                <button
                  type="button"
                  onClick={handleAutoGenerateTopic}
                  disabled={topicGenerating}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI New Topic</span>
                </button>
              </div>

              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live Speech-to-Text · Native Mistake Breakdown · Fluency Scoring
              </p>
            </div>

            {!aiCallActive ? (
              <button
                type="button"
                onClick={handleStartAiCall}
                className="w-full py-3.5 px-6 rounded-xl text-sm sm:text-base font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer flex items-center justify-center gap-2.5 shadow-[0_0_24px_-6px_rgba(16,185,129,0.7)]"
              >
                <Bot className="w-5 h-5" />
                <span>Start 1-on-1 Call with AI Partner</span>
              </button>
            ) : (
              <div className="rounded-2xl border border-emerald-500/40 bg-slate-50 dark:bg-[#050b18] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      AI Partner Live · {selectedTopic}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !aiVoiceOn;
                        setAiVoiceOn(next);
                        if (!next) window.speechSynthesis?.cancel();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {aiVoiceOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5" />}
                      <span>{aiVoiceOn ? 'Voice On' : 'Voice Off'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        window.speechSynthesis?.cancel();
                        setAiCallActive(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>End Call</span>
                    </button>
                  </div>
                </div>

                {/* Live 4-Metric Fluency Scorecard */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Fluency', val: aiScores.fluency, color: 'text-cyan-500' },
                    { label: 'Grammar', val: aiScores.grammar, color: 'text-emerald-500' },
                    { label: 'Vocabulary', val: aiScores.vocab, color: 'text-purple-500' },
                    { label: 'Confidence', val: aiScores.confidence, color: 'text-amber-500' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1224] px-3 py-2 text-center"
                    >
                      <div className={`text-lg font-mono font-bold tabular-nums ${m.color}`}>{m.val}%</div>
                      <div className="text-[11px] text-slate-500">{m.label}</div>
                    </div>
                  ))}
                </div>

                {/* Conversation + "Aapka ye nahin, ye hoga" Cards */}
                <div className="max-h-96 overflow-y-auto space-y-3 pr-1">
                  {aiTurns.map((turn) => (
                    <div key={turn.id} className="space-y-2">
                      <div
                        className={`p-3.5 rounded-xl text-sm ${
                          turn.role === 'user'
                            ? 'bg-cyan-500/12 border border-cyan-500/30 ml-3 sm:ml-14 text-slate-900 dark:text-slate-100'
                            : 'bg-white dark:bg-[#0b1224] border border-slate-200 dark:border-slate-800 mr-3 sm:mr-14 text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                            {turn.role === 'user' ? `You (${displayName})` : `AI Speaking Coach (${targetLang})`}
                          </span>
                          {turn.role === 'ai' && (
                            <button
                              type="button"
                              onClick={() => speakText(turn.text, targetMeta.bcp47)}
                              className="text-xs text-emerald-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Listen</span>
                            </button>
                          )}
                        </div>
                        <p className="leading-relaxed">{turn.text}</p>
                      </div>

                      {turn.correction && (
                        <div
                          className={`mr-3 sm:mr-14 rounded-xl border p-3.5 space-y-2 text-xs sm:text-sm ${
                            turn.correction.hasMistake
                              ? 'border-amber-500/40 bg-amber-500/8'
                              : 'border-emerald-500/40 bg-emerald-500/8'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-amber-600 dark:text-amber-300">
                              {turn.correction.hasMistake
                                ? `Coaching in ${comfortMeta.shortLabel}: “Aapka ye nahin, ye hoga”`
                                : `Great phrasing! Pro Coach Note (${comfortMeta.shortLabel})`}
                            </span>
                            <button
                              type="button"
                              onClick={() => speakText(turn.correction!.betterVersion, targetMeta.bcp47)}
                              className="text-xs text-cyan-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Hear Better</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300">
                              <span className="block font-semibold opacity-75">You said:</span>
                              {turn.correction.youSaid}
                            </div>
                            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                              <span className="block font-semibold opacity-75">Ye hoga (Better):</span>
                              {turn.correction.betterVersion}
                            </div>
                          </div>

                          <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                            {turn.correction.explanationInComfortLanguage}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                  {aiThinking && (
                    <div className="flex items-center gap-2 text-xs text-emerald-500 px-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>AI Partner is listening & analyzing in {comfortMeta.shortLabel}...</span>
                    </div>
                  )}
                </div>

                {/* Speak or Type Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendAiTurn();
                  }}
                  className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() =>
                      startMicDictation(
                        (spoken) => {
                          setAiInput(spoken);
                          void handleSendAiTurn(spoken);
                        },
                        setAiListeningMic,
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      aiListeningMic
                        ? 'border-rose-500 bg-rose-500 text-white animate-pulse'
                        : 'border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                    <span>{aiListeningMic ? 'Listening...' : 'Speak'}</span>
                  </button>
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder={`Speak or type your reply in ${targetLang}...`}
                    className="w-full sm:w-auto flex-1 min-w-0 sm:min-w-[200px] px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b1224] text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={aiThinking || !aiInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: GROUP DISCUSSION (1v1, 4-10 ROOM & AI) */}
      {activeTab === 'gd' && (
        <section className="space-y-6">
          {!activeGdRoom ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                    Live Group Discussion Rooms (4–10 Students + AI Panelist)
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Join an active WebSocket GD room or launch your own room with a custom placement topic.
                  </p>
                </div>

                <form onSubmit={handleCreateGdRoom} className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <input
                    type="text"
                    value={newGdTitle}
                    onChange={(e) => setNewGdTitle(e.target.value)}
                    placeholder="New GD room name..."
                    className="flex-1 sm:flex-initial min-w-0 px-3 py-2 rounded-lg text-sm border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1224] text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create GD Room</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {gdRooms.map((room) => (
                  <div
                    key={room.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">
                          {room.participants.length} / {room.maxSize} Live
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-500 font-semibold">
                          Open
                        </span>
                      </div>
                      <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                        {room.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">Topic: {room.topic}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJoinGdRoom(room.id)}
                      className="w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white cursor-pointer"
                    >
                      Join GD Room
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-cyan-500/40 bg-white dark:bg-[#070d1d] p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-mono text-cyan-500">
                    LIVE GD ROOM · {activeGdRoom.participants.length}/10 PARTICIPANTS
                  </span>
                  <h3 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    {activeGdRoom.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                    Topic: <strong className="text-amber-400">{activeGdRoom.topic}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (gdTimerRunning) {
                        setGdTimerRunning(false);
                      } else {
                        setGdTimerSec(60);
                        setGdTimerRunning(true);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono font-semibold border border-amber-500/40 bg-amber-500/10 text-amber-400 cursor-pointer"
                  >
                    <Timer className="w-4 h-4" />
                    <span>{gdTimerRunning ? `${gdTimerSec}s Left` : 'Start 60s Turn Timer'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleInviteGdPanelist}
                    disabled={gdPanelistBusy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-emerald-500/40 bg-emerald-500/12 text-emerald-400 cursor-pointer disabled:opacity-60"
                  >
                    {gdPanelistBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                    <span>Invite AI Panelist</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      wsRef.current?.send(JSON.stringify({ type: 'gd:leave' }));
                      setActiveGdRoom(null);
                      setGdTimerRunning(false);
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600 text-white cursor-pointer"
                  >
                    Leave Room
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Live Participants ({activeGdRoom.participants.length})
                  </h4>
                  <ul className="space-y-2">
                    {activeGdRoom.participants.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {p.name} {p.id === clientId ? '(You)' : ''}
                        </span>
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="block text-[11px] text-slate-500">Sync New GD Topic</label>
                    <input
                      type="text"
                      value={gdTopicInput}
                      onChange={(e) => setGdTopicInput(e.target.value)}
                      placeholder="New GD topic..."
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!gdTopicInput.trim()) return;
                        wsRef.current?.send(JSON.stringify({ type: 'gd:topic', topic: gdTopicInput.trim() }));
                        setGdTopicInput('');
                      }}
                      className="w-full py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/15 text-cyan-500 border border-cyan-500/30 cursor-pointer"
                    >
                      Update Room Topic
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 flex flex-col justify-between gap-3 min-h-[360px]">
                  <div className="flex-1 overflow-y-auto space-y-2.5 max-h-80 pr-1">
                    {activeGdRoom.messages.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-12">
                        Share your opening argument below, or click “Invite AI Panelist” to start with a moderator insight.
                      </p>
                    ) : (
                      activeGdRoom.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`p-3 rounded-xl text-xs sm:text-sm whitespace-pre-line ${
                            m.isAi
                              ? 'border border-emerald-500/35 bg-emerald-500/10 text-slate-800 dark:text-emerald-100'
                              : m.senderId === clientId
                              ? 'border border-cyan-500/35 bg-cyan-500/12 text-slate-900 dark:text-cyan-100 ml-3 sm:ml-8'
                              : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mr-3 sm:mr-8'
                          }`}
                        >
                          <div className="font-semibold text-[11px] mb-1 opacity-75">{m.senderName}</div>
                          {m.text}
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendGdChat} className="flex flex-wrap sm:flex-nowrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <input
                      type="text"
                      value={gdChatInput}
                      onChange={(e) => setGdChatInput(e.target.value)}
                      placeholder={`Share your GD point in ${targetLang}...`}
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer shrink-0"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Post Point</span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SPEAKING & COMFORT -> TARGET LAB */}
      {activeTab === 'speaking' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                Speaking & {comfortMeta.shortLabel} → {targetMeta.shortLabel} Translation Lab
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Think in {comfortMeta.shortLabel}, speak in {targetLang}, and get instant “Aapka ye nahin, ye hoga” phrasing fixes.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateSpeakingDrill}
              disabled={drillLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-cyan-500/40 bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 cursor-pointer disabled:opacity-60"
            >
              {drillLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span>Generate New Prompt</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-5 space-y-3">
            <span className="text-xs font-mono text-amber-500 font-semibold">
              TRANSLATE & SPEAK THIS IN {targetLang.toUpperCase()}
            </span>
            <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              {drillPrompt.comfortPrompt}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Hint: {drillPrompt.hintInComfort}</p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => startMicDictation((t) => setDrillAttempt(t), setDrillMicActive)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  drillMicActive
                    ? 'border-rose-500 bg-rose-500 text-white animate-pulse'
                    : 'border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                }`}
              >
                <Mic className="w-4 h-4" />
                <span>{drillMicActive ? 'Listening...' : 'Speak with Mic'}</span>
              </button>
              <input
                type="text"
                value={drillAttempt}
                onChange={(e) => setDrillAttempt(e.target.value)}
                placeholder={`Speak or type in ${targetLang}...`}
                className="w-full sm:w-auto flex-1 min-w-0 sm:min-w-[220px] px-4 py-2.5 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b1224] text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleEvaluateSpeakingDrill}
                disabled={drillLoading || !drillAttempt.trim()}
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
              >
                Check Speaking
              </button>
            </div>

            {drillFeedback && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/8 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-emerald-500">
                    Accuracy Score: {drillFeedback.score}%
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(drillFeedback.idealTargetSentence, targetMeta.bcp47)}
                    className="inline-flex items-center gap-1 text-xs text-cyan-500 hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Hear Ideal Pronunciation</span>
                  </button>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Ideal {targetLang}: “{drillFeedback.idealTargetSentence}”
                </p>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  {drillFeedback.feedbackInComfort}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: LISTENING STUDIO */}
      {activeTab === 'listening' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
                Listening Comprehension Studio ({targetLang})
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Train your ear on realistic workplace & interview briefings, then answer comprehension questions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateListening}
              disabled={listeningGenerating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer disabled:opacity-60"
            >
              {listeningGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Generate New Audio Scenario</span>
            </button>
          </div>

          <div className="rounded-xl border border-cyan-500/30 bg-slate-50 dark:bg-[#0b1224] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-mono text-cyan-500">AUDIO BRIEFING</span>
              <h3 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                {listeningData.title}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[0.85, 1, 1.15].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setListeningRate(r)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                    listeningRate === r
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-500'
                      : 'border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {r}x
                </button>
              ))}
              {!listeningPlaying ? (
                <button
                  type="button"
                  onClick={() => {
                    setListeningPlaying(true);
                    speakText(listeningData.scenarioScript, targetMeta.bcp47, listeningRate);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Play Audio</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.speechSynthesis?.cancel();
                    setListeningPlaying(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-rose-600 text-white cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  <span>Stop</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowTranscript((s) => !s)}
                className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
              </button>
            </div>
          </div>

          {showTranscript && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {listeningData.scenarioScript}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {listeningData.questions.map((q, qIdx) => {
              const picked = listeningAnswers[qIdx];
              const answered = picked !== undefined;
              return (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 space-y-3"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Q{qIdx + 1}. {q.question}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = oIdx === q.correctIndex;
                      const isPicked = oIdx === picked;
                      let cls =
                        'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070d1d] text-slate-700 dark:text-slate-200';
                      if (answered) {
                        if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-500';
                        else if (isPicked) cls = 'border-rose-500 bg-rose-500/15 text-rose-400';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setListeningAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                      {q.explanationInComfort}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 5: READING & WRITING LAB */}
      {activeTab === 'reading-writing' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d1d] p-4 sm:p-7 space-y-5">
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
              Reading & Writing Lab ({targetLang} · Explained in {comfortMeta.shortLabel})
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Draft placement emails, STAR answers, or project pitches and receive instant sentence-level “You wrote → Better version” coaching.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {WRITING_PROMPTS.map((wp) => (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  setSelectedWritingId(wp.id);
                  setWritingReview(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  selectedWritingId === wp.id
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {wp.title}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1224] p-4 text-sm text-slate-800 dark:text-slate-200">
            <strong className="text-cyan-500 block text-xs mb-1">PROMPT</strong>
            {activeWritingPrompt.prompt}
          </div>

          <textarea
            rows={6}
            value={writingDraft}
            onChange={(e) => setWritingDraft(e.target.value)}
            placeholder={`Write your ${targetLang} draft here...`}
            className="w-full p-4 rounded-xl text-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0b1224] text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-500">
              Word count: {writingDraft.trim() ? writingDraft.trim().split(/\s+/).length : 0} words
            </span>
            <button
              type="button"
              onClick={handleAnalyzeWriting}
              disabled={writingBusy || !writingDraft.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-50 cursor-pointer"
            >
              {writingBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>Analyze Draft with AI Coach</span>
            </button>
          </div>

          {writingReview && (
            <div className="rounded-2xl border border-emerald-500/35 bg-slate-50 dark:bg-[#0b1224] p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Overall', val: writingReview.overallScore },
                  { label: 'Clarity', val: writingReview.clarityScore },
                  { label: 'Grammar', val: writingReview.grammarScore },
                  { label: 'Vocabulary', val: writingReview.vocabularyScore },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d1d] p-3 text-center"
                  >
                    <div className="text-xl font-mono font-bold text-cyan-500">{s.val}%</div>
                    <div className="text-xs text-slate-500">{s.label}</div>
                  </div>
                ))}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200">{writingReview.overallFeedbackInComfort}</p>

              {writingReview.mistakes.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                    Mistake Breakdown ({comfortMeta.shortLabel})
                  </h4>
                  {writingReview.mistakes.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-amber-500/25 bg-white dark:bg-[#070d1d] p-3.5 space-y-1.5 text-xs sm:text-sm"
                    >
                      <div className="text-rose-500">You wrote: {m.youWrote}</div>
                      <div className="text-emerald-500 font-medium">Better: {m.betterVersion}</div>
                      <div className="text-slate-600 dark:text-slate-300">{m.explanationInComfort}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-500">Polished {targetLang} Version</span>
                  <button
                    type="button"
                    onClick={() => speakText(writingReview.correctedDraft, targetMeta.bcp47)}
                    className="text-xs text-cyan-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </button>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {writingReview.correctedDraft}
                </p>
              </div>
            </div>
          )}
        </section>
      )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
