import React, { useState, useEffect, useMemo } from 'react';
import { 
  User, 
  Users, 
  GraduationCap, 
  Heart, 
  MessageCircle, 
  Send, 
  WifiOff, 
  Wifi, 
  Settings, 
  Languages, 
  SignalLow, 
  SignalHigh, 
  Trophy, 
  BookOpen, 
  ChevronRight, 
  Plus, 
  TrendingUp, 
  AlertCircle,
  X,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

// Firebase Imports
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp, 
  Timestamp,
  setDoc
} from 'firebase/firestore';
import { 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { db, auth, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// --- Types ---
type Role = 'student' | 'teacher' | 'parent' | null;
type Language = 'en' | 'kn' | 'hi';

interface StudentData {
  id: string;
  name: string;
  class: string;
  attendance: number;
  scores: {
    math: number;
    science: number;
    english: number;
    social: number;
  };
  dailyGoal: string;
  badges: string[];
  createdAt?: any;
  updatedAt?: any;
}

// ... existing translations ...

// --- Translations ---
const translations: Record<Language, any> = {
  en: {
    title: 'GramaLearn',
    subtitle: 'Rural Learning Tracker',
    selectRole: 'Select Your Role',
    student: 'Student',
    teacher: 'Teacher',
    parent: 'Parent',
    studentDesc: 'Track your personal progress and goals',
    teacherDesc: 'Manage your students and class data',
    parentDesc: 'Monitor your child’s learning journey',
    lowBandwidth: 'Low Bandwidth Mode',
    offline: 'Offline Mode Active',
    online: 'Online',
    attendance: 'Attendance',
    scores: 'Subject Scores',
    math: 'Math',
    science: 'Science',
    english: 'English',
    social: 'Social Studies',
    avgScore: 'Average Score',
    weakSubject: 'Area for Improvement',
    suggestions: 'AI-Based Suggestions',
    goal: 'Daily Goal',
    addStudent: 'Add Student',
    studentList: 'Student List',
    classAvg: 'Class Average',
    performance: 'Performance',
    back: 'Back',
    chatbotTitle: 'GramaLearn Buddy',
    chatPlaceholder: 'Ask me anything...',
    consistentLearner: 'Consistent Learner',
    good: 'Good',
    attention: 'Needs Attention',
    poor: 'Poor',
    alerts: 'Important Alerts',
    noStudents: 'No students added yet.',
    name: 'Name',
    class: 'Class',
    save: 'Save',
    cancel: 'Cancel',
    deleteConfirm: 'Are you sure you want to delete this student?',
    suggestions_math: 'Practice 10 Math problems today.',
    suggestions_science: 'Revise Habitat chapter in Science.',
    suggestions_english: 'Read one short story in English.',
    suggestions_social: 'Review the Map of India.',
    general_high_attendance: 'Great attendance! Keep it up.',
    general_low_attendance: 'Try to attend more classes consistently.',
    login: 'Login',
    logout: 'Logout',
    signup: 'Sign Up',
    email: 'Email',
    password: 'Password',
    or: 'Or',
    continueWithGoogle: 'Continue with Google',
    noAccount: "Don't have an account?",
    haveAccount: 'Already have an account?',
    authError_operationNotAllowed: 'Email/Password auth is not enabled in Firebase. Please enable it in the console.',
  },
  kn: {
    title: 'ಗ್ರಾಮಲರ್ನ್',
    subtitle: 'ಗ್ರಾಮೀಣ ಶಿಕ್ಷಣ ಪ್ರಗತಿ ಟ್ರ್ಯಾಕರ್',
    selectRole: 'ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ',
    student: 'ವಿದ್ಯಾರ್ಥಿ',
    teacher: 'ಶಿಕ್ಷಕರು',
    parent: 'ಪೋಷಕರು',
    studentDesc: 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಪ್ರಗತಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    teacherDesc: 'ನಿಮ್ಮ ವಿದ್ಯಾರ್ಥಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ',
    parentDesc: 'ಮಗುವಿನ ಕಲಿಕೆಯನ್ನು ಮೇಲ್ವಿಚಾರಣೆ ಮಾಡಿ',
    lowBandwidth: 'ಕಡಿಮೆ ಬ್ಯಾಂಡ್‌ವಿಡ್ತ್ ಮೋಡ್',
    offline: 'ಆಫ್‌ಲೈನ್ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ',
    online: 'ಆನ್‌ಲೈನ್',
    attendance: 'ಹಾಜರಾತಿ',
    scores: 'ವಿಷಯದ ಅಂಕಗಳು',
    math: 'ಗಣಿತ',
    science: 'ವಿಜ್ಞಾನ',
    english: 'ಇಂಗ್ಲಿಷ್',
    social: 'ಸಮಾಜ ವಿಜ್ಞಾನ',
    avgScore: 'ಸರಾಸರಿ ಅಂಕ',
    weakSubject: 'ಸುಧಾರಣೆಯ ಅಗತ್ಯವಿರುವ ವಿಷಯ',
    suggestions: 'AI ಸಲಹೆಗಳು',
    goal: 'ದೈನಂದಿನ ಗುರಿ',
    addStudent: 'ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಸೇರಿಸಿ',
    studentList: 'ವಿದ್ಯಾರ್ಥಿಗಳ ಪಟ್ಟಿ',
    classAvg: 'ತರಗತಿಯ ಸರಾಸರಿ',
    performance: 'ಕಾರ್ಯಕ್ಷಮತೆ',
    back: 'ಹಿಂದಕ್ಕೆ',
    chatbotTitle: 'ಗ್ರಾಮಲರ್ನ್ ಗೆಳೆಯ',
    chatPlaceholder: 'ಏನಾದರೂ ಕೇಳಿ...',
    consistentLearner: 'ನಿರಂತರ ಕಲಿಯುವವ',
    good: 'ಉತ್ತಮ',
    attention: 'ಗಮನ ಹರಿಸಬೇಕಾಗಿದೆ',
    poor: 'ಕಡಿಮೆ',
    alerts: 'ಪ್ರಮುಖ ಎಚ್ಚರಿಕೆಗಳು',
    noStudents: 'ಯಾವುದೇ ವಿದ್ಯಾರ್ಥಿಗಳು ಇಲ್ಲ.',
    name: 'ಹೆಸರು',
    class: 'ತರಗತಿ',
    save: 'ಉಳಿಸಿ',
    cancel: 'ರದ್ದುಗೊಳಿಸಿ',
    deleteConfirm: 'ಈ ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಡಿಲೀಟ್ ಮಾಡಬೇಕೆ?',
    suggestions_math: 'ಇಂದು 10 ಗಣಿತ ಸಮಸ್ಯೆಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ.',
    suggestions_science: 'ವಿಜ್ಞಾನದ ಅಧ್ಯಾಯ 2 ಅನ್ನು ಓದಿ.',
    suggestions_english: 'ಒಂದು ಸಣ್ಣ ಕಥೆಯನ್ನು ಓದಿ.',
    suggestions_social: 'ಭಾರತದ ಭೂಪಟವನ್ನು ಗಮನಿಸಿ.',
    general_high_attendance: 'ಉತ್ತಮ ಹಾಜರಾತಿ! ಹೀಗೆ ಮುಂದುವರೆಸಿ.',
    general_low_attendance: 'ಹೆಚ್ಚಿನ ತರಗತಿಗಳಿಗೆ ಹಾಜರಾಗಲು ಪ್ರಯತ್ನಿಸಿ.',
    login: 'ಲಾಗಿನ್',
    logout: 'ಲಾಗ್ ಔಟ್',
    signup: 'ಸೈನ್ ಅಪ್',
    email: 'ಇಮೇಲ್',
    password: 'ಪಾಸ್ವರ್ಡ್',
    or: 'ಅಥವಾ',
    continueWithGoogle: 'ಗೂಗಲ್ ಮೂಲಕ ಮುಂದುವರಿಯಿರಿ',
    noAccount: 'ಖಾತೆ ಇಲ್ಲವೇ?',
    haveAccount: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?',
    authError_operationNotAllowed: 'ಇಮೇಲ್ ಲಾಗಿನ್ ಅನ್ನು ಸಕ್ರಿಯಗೊಳಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಫೈರ್‌ಬೇಸ್ ಕನ್ಸೋಲ್‌ನಲ್ಲಿ ಸಕ್ರಿಯಗೊಳಿಸಿ.',
  },
  hi: {
    title: 'ग्रामलर्न',
    subtitle: 'ग्रामीण शिक्षा प्रगति ट्रैकर',
    selectRole: 'अपनी भूमिका चुनें',
    student: 'छात्र',
    teacher: 'शिक्षक',
    parent: 'अभिभावक',
    studentDesc: 'अपनी व्यक्तिगत प्रगति को ट्रैक करें',
    teacherDesc: 'अपने छात्रों का प्रबंधन करें',
    parentDesc: 'अपने बच्चे की शिक्षा पर नज़र रखें',
    lowBandwidth: 'लो बैंडविड्थ मोड',
    offline: 'ऑफलाइन मोड सक्रिय',
    online: 'ऑनलाइन',
    attendance: 'उपस्थिति',
    scores: 'विषय के अंक',
    math: 'गणित',
    science: 'विज्ञान',
    english: 'अंग्रेजी',
    social: 'सामाजिक विज्ञान',
    avgScore: 'औसत अंक',
    weakSubject: 'सुधार का क्षेत्र',
    suggestions: 'AI सुझाव',
    goal: 'दैनिक लक्ष्य',
    addStudent: 'छात्र जोड़ें',
    studentList: 'छात्र सूची',
    classAvg: 'कक्षा का औसत',
    performance: 'प्रदर्शन',
    back: 'पीछे',
    chatbotTitle: 'ग्रामलर्न दोस्त',
    chatPlaceholder: 'मुझसे कुछ भी पूछें...',
    consistentLearner: 'लगातार सीखने वाले',
    good: 'अच्छा',
    attention: 'ध्यान देने की आवश्यकता',
    poor: 'कमजोर',
    alerts: 'महत्वपूर्ण अलर्ट',
    noStudents: 'अभी तक कोई छात्र नहीं जोड़ा गया।',
    name: 'नाम',
    class: 'कक्षा',
    save: 'सहेजें',
    cancel: 'रद्द करें',
    deleteConfirm: 'क्या आप इस छात्र को हटाना चाहते हैं?',
    suggestions_math: 'आज गणित के 10 सवाल हल करें।',
    suggestions_science: 'विज्ञान का अध्याय 2 दोहराएं।',
    suggestions_english: 'अंग्रेजी में एक छोटी कहानी पढ़ें।',
    suggestions_social: 'भारत के नक्शे का अध्ययन करें।',
    general_high_attendance: 'शानदार उपस्थिति! इसे बनाए रखें।',
    general_low_attendance: 'अधिक कक्षाओं में उपस्थित होने का प्रयास करें।',
    login: 'लॉग इन करें',
    logout: 'लॉग आउट',
    signup: 'साइन अप करें',
    email: 'ईमेल',
    password: 'पासवर्ड',
    or: 'या',
    continueWithGoogle: 'गूगल के साथ जारी रखें',
    noAccount: 'खाता नहीं है?',
    haveAccount: 'पहले से खाता है?',
    authError_operationNotAllowed: 'ईमेल/पासवर्ड लॉगइन सक्षम नहीं है। कृपया इसे फायरबेस कंसोल में सक्षम करें।',
  }
};

// --- Initial Data ---
const DEFAULT_STUDENTS: StudentData[] = [
  {
    id: '1',
    name: 'Ravi Kumar',
    class: '7A',
    attendance: 85,
    scores: { math: 45, science: 78, english: 62, social: 88 },
    dailyGoal: 'Complete Math Chapter 4',
    badges: ['Consistent Learner']
  },
  {
    id: '2',
    name: 'Deepa S',
    class: '7A',
    attendance: 65,
    scores: { math: 92, science: 85, english: 90, social: 82 },
    dailyGoal: 'Practice English Grammar',
    badges: ['Science Star']
  }
];

export default function App() {
  const [role, setRole] = useState<Role>(null);
  const [lang, setLang] = useState<Language>('en');
  const [isLowBandwidth, setIsLowBandwidth] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [students, setStudents] = useState<StudentData[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ text: string, sender: 'user' | 'bot' }[]>([
    { text: 'Hello! How can I help you today?', sender: 'bot' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [authError, setAuthError] = useState('');

  // Sync with Firestore
  useEffect(() => {
    // Auth Listener
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsAuthReady(true);
    });

    // Offline Listener
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Data Listener
  useEffect(() => {
    if (!isAuthReady) return;

    const q = query(collection(db, 'students'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as StudentData[];
      
      // If DB is empty, seed with initial data
      if (docs.length === 0) {
        DEFAULT_STUDENTS.forEach(async (s) => {
          try {
            const { id, ...data } = s;
            await setDoc(doc(db, 'students', id), {
              ...data,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          } catch (e) {
            console.error("Seeding failed", e);
          }
        });
      } else {
        setStudents(docs);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'students');
    });

    return () => unsubscribe();
  }, [isAuthReady]);

  const saveStudents = (newData: StudentData[]) => {
    // This is now handled by individual firebase actions (add/update/delete)
    // We still keep the state managed by onSnapshot
  };

  const t = (key: string) => translations[lang][key] || key;

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleEmailAuth = async () => {
    setAuthError('');
    try {
      if (isSigningUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setAuthError(t('authError_operationNotAllowed'));
      } else {
        setAuthError(err.message);
      }
    }
  };

  const handleLogout = () => signOut(auth);

  // --- Sub-Components ---

  const AuthScreen = () => (
    <div className="min-h-screen bg-bg-app flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card max-w-sm w-full space-y-6"
      >
        <div className="text-center">
          <div className="w-16 h-16 bg-emerald-deep rounded-2xl flex items-center justify-center text-white font-bold text-3xl mx-auto mb-4">G</div>
          <h1 className="text-3xl font-extrabold text-ink tracking-tight">{t('title')}</h1>
          <p className="text-text-slate font-medium">{t(isSigningUp ? 'signup' : 'login')}</p>
        </div>

        <div className="space-y-4">
          <button 
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 bg-white border border-border-subtle hover:bg-slate-50 transition-all rounded-xl py-3 px-4 font-bold text-ink"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            {t('continueWithGoogle')}
          </button>

          <div className="flex items-center gap-4 text-text-slate text-[11px] font-bold uppercase">
            <div className="h-[1px] flex-1 bg-border-subtle" />
            {t('or')}
            <div className="h-[1px] flex-1 bg-border-subtle" />
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('email')}</label>
              <input 
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none focus:ring-2 focus:ring-emerald-deep" 
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('password')}</label>
              <input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none focus:ring-2 focus:ring-emerald-deep" 
                placeholder="••••••••"
              />
            </div>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 text-crimson text-xs font-bold rounded-xl border border-red-100">
              {authError}
            </div>
          )}

          <button 
            onClick={handleEmailAuth}
            className="w-full btn-primary py-3 font-bold"
          >
            {t(isSigningUp ? 'signup' : 'login')}
          </button>

          <p className="text-center text-sm text-text-slate">
            {t(isSigningUp ? 'haveAccount' : 'noAccount')}{' '}
            <button 
              onClick={() => setIsSigningUp(!isSigningUp)}
              className="text-emerald-deep font-bold hover:underline"
            >
              {t(isSigningUp ? 'login' : 'signup')}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );

  const Navbar = () => (
    <nav className="bg-white border-b border-border-subtle p-6 sticky top-0 z-40 backdrop-blur-md bg-opacity-90">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setRole(null)}>
          <div className="w-10 h-10 bg-emerald-deep rounded-xl flex items-center justify-center text-white font-bold text-xl">
            G
          </div>
          <h1 className="font-extrabold text-2xl tracking-tighter text-ink">{t('title')}</h1>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          {/* Low Bandwidth Toggle */}
          <div className="hidden md:flex items-center bg-white border border-border-subtle rounded-full px-4 py-1.5 gap-2 text-[12px] font-bold">
            <span className="text-text-slate">Low Bandwidth</span>
            <button 
              onClick={() => setIsLowBandwidth(!isLowBandwidth)}
              className={`px-2 py-0.5 rounded-md transition-all ${isLowBandwidth ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}
            >
              {isLowBandwidth ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Lang Toggle */}
          <div className="flex items-center gap-2">
            {(['en', 'kn', 'hi'] as Language[]).filter(l => l === lang).map(l => (
              <button 
                key={l}
                onClick={() => {
                  const next = lang === 'en' ? 'kn' : lang === 'kn' ? 'hi' : 'en';
                  setLang(next);
                }}
                className="btn-pill"
              >
                🌐 {l === 'en' ? 'English (EN)' : l === 'kn' ? 'Kannada (KN)' : 'Hindi (HI)'}
              </button>
            ))}
          </div>

          {/* Role Display as pills in Navbar only if role is set */}
          {role && (
            <div className="hidden lg:flex gap-2">
              <button onClick={() => setRole('student')} className={`btn-pill ${role === 'student' ? 'active' : ''}`}>👤 {t('student')}</button>
              <button onClick={() => setRole('teacher')} className={`btn-pill ${role === 'teacher' ? 'active' : ''}`}>👨‍🏫 {t('teacher')}</button>
              <button onClick={() => setRole('parent')} className={`btn-pill ${role === 'parent' ? 'active' : ''}`}>🏠 {t('parent')}</button>
            </div>
          )}
          <button onClick={handleLogout} className="btn-pill text-crimson">🚪 {t('logout')}</button>
        </div>
      </div>
      
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-emerald-deep text-white text-[11px] text-center py-1.5 font-bold fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center gap-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse" /> {t('offline')}
        </div>
      )}
    </nav>
  );

  const RoleCard = ({ type, icon: Icon, color, title, desc }: any) => (
    <motion.button
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => setRole(type)}
      className="card flex flex-col items-start gap-4 text-left group hover:border-emerald-deep transition-all cursor-pointer w-full"
    >
      <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center transition-all group-hover:scale-110 shadow-lg`}>
        <Icon className="text-white" size={28} />
      </div>
      <div>
        <h3 className="font-bold text-2xl tracking-tight text-ink">{title}</h3>
        <p className="text-sm font-medium text-text-slate leading-relaxed mt-1">{desc}</p>
      </div>
      <div className="w-full h-[1px] bg-border-subtle my-2" />
      <div className="flex items-center gap-2 text-emerald-deep font-bold text-[13px] uppercase tracking-wider">
        Enter Dashboard <ChevronRight size={16} />
      </div>
    </motion.button>
  );

  const Chatbot = () => {
    const handleSend = () => {
      if (!chatInput.trim()) return;
      const userMsg = chatInput;
      setChatMessages(prev => [...prev, { text: userMsg, sender: 'user' }]);
      setChatInput('');

      // Rule based response
      let botResponse = "I'm not sure about that. Try asking about your performance or what to study.";
      const lowInput = userMsg.toLowerCase();
      
      if (lowInput.includes('study') || lowInput.includes('what to do')) {
        botResponse = "Today you should focus on your weakest subject. Check your suggestions section!";
      } else if (lowInput.includes('performance') || lowInput.includes('marks') || lowInput.includes('score')) {
        botResponse = "Your overall performance is being tracked safely. Check the charts for details!";
      } else if (lowInput.includes('weak') || lowInput.includes('improve')) {
        botResponse = "It looks like Math might need some extra attention. Revise Chapter 2 & 3.";
      } else if (lowInput.includes('hello') || lowInput.includes('hi')) {
        botResponse = "Hello! I am your GramaLearn buddy. How can I help you study today?";
      }

      setTimeout(() => {
        setChatMessages(prev => [...prev, { text: botResponse, sender: 'bot' }]);
      }, 600);
    };

    return (
      <>
        <button 
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-emerald-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-emerald-700 transition-all z-50 animate-bounce active:scale-90"
        >
          <MessageCircle size={28} />
        </button>

        <AnimatePresence>
          {isChatOpen && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="fixed bottom-24 right-6 w-[calc(100vw-3rem)] md:w-80 h-96 bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col z-50 overflow-hidden"
            >
              <div className="p-4 bg-emerald-600 text-white flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <MessageCircle size={18} />
                  <span className="font-bold">{t('chatbotTitle')}</span>
                </div>
                <button onClick={() => setIsChatOpen(false)}><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                {chatMessages.map((m, i) => (
                  <div key={i} className={`max-w-[80%] p-3 rounded-2xl text-sm ${m.sender === 'bot' ? 'bg-slate-100 self-start rounded-tl-none' : 'bg-emerald-600 text-white self-end rounded-tr-none'}`}>
                    {m.text}
                  </div>
                ))}
              </div>
              <div className="p-3 border-t flex gap-2">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={t('chatPlaceholder')}
                  className="flex-1 bg-slate-50 rounded-xl px-4 py-2 border-none focus:ring-1 focus:ring-emerald-500 text-sm"
                />
                <button onClick={handleSend} className="bg-emerald-600 p-2 rounded-xl text-white"><Send size={18} /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  };

  // --- Dashboards ---

  const StudentDashboard = () => {
    const student = students[0];
    if (!student) return <div>No data.</div>;

    const scores = Object.entries(student.scores);
    const weakSubject: any = scores.reduce((prev, curr) => prev[1] < curr[1] ? prev : curr);

    const chartData = {
      labels: [t('math'), t('science'), t('english'), t('social')],
      datasets: [{
        label: t('scores'),
        data: [student.scores.math, student.scores.science, student.scores.english, student.scores.social],
        backgroundColor: [
          '#EF4444', '#10b981', '#10b981', '#10b981'
        ],
        borderRadius: 12,
      }]
    };

    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-20">
        <div className="bento-grid">
          {/* Profile Card (Span 2) */}
          <div className="card col-span-1 md:col-span-2 bg-emerald-soft border-emerald-deep">
            <div className="card-title">Profile Status</div>
            <h2 className="text-3xl font-bold mt-2">Namaste, {student.name}!</h2>
            <div className="bg-emerald-deep text-white px-3 py-1 rounded-md text-xs font-bold w-fit mt-3">
              Grade {student.class}
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {student.badges.map(b => (
                <span key={b} className="bg-white px-3 py-2 rounded-xl text-xs font-bold border border-emerald-deep flex items-center gap-2">
                  🏆 {t('consistentLearner')}
                </span>
              ))}
              <span className="bg-white px-3 py-2 rounded-xl text-xs font-bold border border-emerald-deep flex items-center gap-2">
                ⭐ 450 Points
              </span>
            </div>
          </div>

          {/* Attendance Card */}
          <div className="card">
            <div className="card-title">{t('attendance')}</div>
            <div className="text-6xl font-extrabold text-emerald-deep leading-none mt-2">
              {student.attendance}%
            </div>
            <div className="mt-auto text-[12px] text-text-slate font-medium">
              Excellent regularity!
            </div>
          </div>

          {/* Critical Area Card */}
          <div className="card bg-red-50 border-crimson">
            <div className="card-title !text-crimson">Needs Attention</div>
            <div className="text-2xl font-bold mt-1 text-ink">{t(weakSubject[0])}</div>
            <div className="text-sm font-medium mt-2 text-text-slate">Score: {weakSubject[1]}/100</div>
            <div className="mt-auto text-[11px] font-bold uppercase text-crimson">
              Critical Area: {weakSubject[0] === 'math' ? 'Fractions' : 'Key Concepts'}
            </div>
          </div>

          {/* Subject Scores Chart (Span-v2 alternative handled by grid rows if height set) */}
          <div className="card md:row-span-2">
            <div className="card-title">{t('scores')}</div>
            {!isLowBandwidth ? (
              <div className="flex-1 min-h-[300px]">
                <Bar 
                  options={{ 
                    responsive: true, 
                    maintainAspectRatio: false, 
                    indexAxis: 'y',
                    plugins: { legend: { display: false } },
                    scales: { x: { max: 100 } }
                  }} 
                  data={chartData} 
                />
              </div>
            ) : (
              <div className="space-y-3 mt-2">
                {scores.map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center p-3 bg-bg-app rounded-xl">
                    <span className="font-semibold">{t(key)}</span>
                    <span className="font-bold underline">{val as number}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Suggestions (Span 2) */}
          <div className="card col-span-1 md:col-span-2 bg-saffron-soft border-saffron">
            <div className="card-title !text-saffron">AI Tutor Insights</div>
            <div className="space-y-4 pt-2">
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-saffron rounded-full flex items-center justify-center text-white font-bold shrink-0">!</div>
                <div>
                  <div className="font-bold">Focus on {t(weakSubject[0])}</div>
                  <div className="text-[13px] opacity-80">{t(`suggestions_${weakSubject[0]}`)}</div>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 bg-saffron rounded-full flex items-center justify-center text-white font-bold shrink-0">✓</div>
                <div>
                  <div className="font-bold">Attendance Merit</div>
                  <div className="text-[13px] opacity-80">{student.attendance > 75 ? t('general_high_attendance') : t('general_low_attendance')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Daily Goals */}
          <div className="card">
            <div className="card-title">Daily Goals</div>
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-emerald-deep rounded bg-emerald-deep flex items-center justify-center">
                  <X size={12} className="text-white rotate-45" /> 
                </div>
                <span className="text-sm line-through opacity-50 font-medium">Morning Revision</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-emerald-deep rounded"></div>
                <span className="text-sm font-medium">{student.dailyGoal}</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-emerald-deep rounded"></div>
                <span className="text-sm font-medium">Science Project</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const TeacherDashboard = () => {
    const [showAdd, setShowAdd] = useState(false);
    const [formData, setFormData] = useState({
      name: '', class: '', att: 80, math: 50, sci: 50, eng: 50, soc: 50
    });

    const avgPerf = useMemo(() => {
      if (students.length === 0) return 0;
      const allSum = students.reduce((acc, s) => acc + (s.scores.math + s.scores.science + s.scores.english + s.scores.social) / 4, 0);
      return Math.round(allSum / students.length);
    }, [students]);

    const handleAdd = async () => {
      if (!formData.name) return;
      try {
        await addDoc(collection(db, 'students'), {
          name: formData.name,
          class: formData.class || 'N/A',
          attendance: formData.att,
          scores: {
            math: Number(formData.math),
            science: Number(formData.sci),
            english: Number(formData.eng),
            social: Number(formData.soc),
          },
          dailyGoal: 'Keep learning!',
          badges: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        setShowAdd(false);
        setFormData({ name: '', class: '', att: 80, math: 50, sci: 50, eng: 50, soc: 50 });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'students');
      }
    };

    const handleDelete = async (id: string) => {
      if (confirm(t('deleteConfirm'))) {
        try {
          await deleteDoc(doc(db, 'students', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
        }
      }
    };

    const classChartData = {
      labels: [t('math'), t('science'), t('english'), t('social')],
      datasets: [{
        label: t('classAvg'),
        data: students.length ? [
          Math.round(students.reduce((a, b) => a + b.scores.math, 0) / students.length),
          Math.round(students.reduce((a, b) => a + b.scores.science, 0) / students.length),
          Math.round(students.reduce((a, b) => a + b.scores.english, 0) / students.length),
          Math.round(students.reduce((a, b) => a + b.scores.social, 0) / students.length),
        ] : [0,0,0,0],
        backgroundColor: '#10b981',
        borderRadius: 12,
      }]
    };

    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-20">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-extrabold text-ink">{t('teacher')} Dashboard</h2>
          <button onClick={() => setShowAdd(true)} className="btn-primary py-2.5 px-6 text-sm"><Plus size={18} /> {t('addStudent')}</button>
        </div>

        <div className="bento-grid">
          <div className="card border-b-blue-500 border-b-4">
            <div className="card-title">{t('classAvg')}</div>
            <h3 className="text-6xl font-black text-blue-600 leading-tight">{avgPerf}%</h3>
            <p className="text-[11px] text-text-slate font-bold mt-2 uppercase">Combined Metrics</p>
          </div>

          <div className="card col-span-1 md:col-span-3">
            <div className="card-title">{t('performance')} - {t('classAvg')}</div>
            {!isLowBandwidth ? (
              <div className="h-44">
                <Bar options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }} data={classChartData} />
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-4 mt-2">
                {[t('math'), t('science'), t('english'), t('social')].map((s, i) => (
                  <div key={s} className="bg-bg-app p-3 rounded-xl text-center">
                    <p className="text-[10px] text-text-slate font-bold uppercase">{s}</p>
                    <p className="font-black text-lg">{classChartData.datasets[0].data[i]}%</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card col-span-full">
            <div className="card-title">{t('studentList')}</div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-text-slate border-b border-border-subtle">
                    <th className="py-3 px-2">{t('name')}</th>
                    <th className="py-3 px-2 text-center">{t('class')}</th>
                    <th className="py-3 px-2 text-center">{t('attendance')}</th>
                    <th className="py-3 px-2 text-center">Avg</th>
                    <th className="py-3 px-2 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {students.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-2 font-bold text-ink">{s.name}</td>
                      <td className="py-4 px-2 text-center font-medium">{s.class}</td>
                      <td className={`py-4 px-2 text-center font-extrabold ${s.attendance < 75 ? 'text-crimson' : 'text-emerald-deep'}`}>{s.attendance}%</td>
                      <td className="py-4 px-2 text-center font-bold">{Math.round((s.scores.math + s.scores.science + s.scores.english + s.scores.social) / 4)}%</td>
                      <td className="py-4 px-2 text-right">
                        <button onClick={() => handleDelete(s.id)} className="text-slate-300 hover:text-crimson transition-colors p-2"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {students.length === 0 && (
              <div className="py-10 text-center text-text-slate italic">{t('noStudents')}</div>
            )}
          </div>
        </div>

        <AnimatePresence>
          {showAdd && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowAdd(false)} />
              <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="relative bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl">
                <h2 className="text-xl font-bold mb-6">{t('addStudent')}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('name')}</label>
                    <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none focus:ring-2 focus:ring-emerald-deep" placeholder="e.g. Ramesh Kumar" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('class')}</label>
                    <input type="text" value={formData.class} onChange={e => setFormData({...formData, class: e.target.value})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none focus:ring-2 focus:ring-emerald-deep" placeholder="e.g. 7A" />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('attendance')} (%)</label>
                      <input type="number" value={formData.att} onChange={e => setFormData({...formData, att: Number(e.target.value)})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('math')}</label>
                      <input type="number" value={formData.math} onChange={e => setFormData({...formData, math: Number(e.target.value)})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('science')}</label>
                      <input type="number" value={formData.sci} onChange={e => setFormData({...formData, sci: Number(e.target.value)})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('english')}</label>
                      <input type="number" value={formData.eng} onChange={e => setFormData({...formData, eng: Number(e.target.value)})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none" />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-text-slate uppercase mb-1 block">{t('social')}</label>
                      <input type="number" value={formData.soc} onChange={e => setFormData({...formData, soc: Number(e.target.value)})} className="w-full bg-slate-100 rounded-xl px-4 py-3 border-none" />
                    </div>
                    <div className="bg-emerald-soft p-3 rounded-xl flex flex-col justify-center border border-emerald-deep/20">
                      <label className="text-[10px] font-bold text-emerald-700 uppercase">Total Marks</label>
                      <div className="text-xl font-black text-emerald-deep">
                        {formData.math + formData.sci + formData.eng + formData.soc} <span className="text-xs opacity-60">/ 400</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <button onClick={handleAdd} className="btn-primary flex-1 py-3 text-sm">{t('save')}</button>
                    <button onClick={() => setShowAdd(false)} className="btn-secondary flex-1 py-3 text-sm">{t('cancel')}</button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const ParentDashboard = () => {
    const child = students[0];
    if (!child) return <div>No data.</div>;

    const avg = Math.round((child.scores.math + child.scores.science + child.scores.english + child.scores.social) / 4);
    const weakSubject: any = Object.entries(child.scores).reduce((prev, curr) => prev[1] < curr[1] ? prev : curr);

    const getStatus = (val: number) => {
      if (val >= 80) return { label: t('good'), color: 'text-emerald-deep', bg: 'bg-emerald-soft' };
      if (val >= 50) return { label: t('attention'), color: 'text-saffron', bg: 'bg-saffron-soft' };
      return { label: t('poor'), color: 'text-crimson', bg: 'bg-red-50' };
    };

    const status = getStatus(avg);
    const attStatus = getStatus(child.attendance >= 75 ? 90 : 30);

    return (
      <div className="max-w-6xl mx-auto pb-20">
        <div className="flex flex-col items-center mb-10">
          <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 shadow-inner mb-4 ring-8 ring-white">
            <User size={48} />
          </div>
          <h2 className="text-4xl font-extrabold text-ink">{child.name}</h2>
          <p className="text-text-slate font-bold uppercase tracking-widest text-[11px] mt-2">Class {child.class}</p>
        </div>

        <div className="bento-grid">
          <div className={`card col-span-1 md:col-span-2 ${status.bg} border-${status.color.replace('text-', '')}`}>
            <div className="card-title opacity-60">{t('performance')}</div>
            <h4 className={`text-5xl font-black ${status.color} mt-2`}>
              {status.label} <span className="text-2xl opacity-60">({avg}%)</span>
            </h4>
            <div className="mt-auto flex items-center gap-2 font-bold text-ink">
              <TrendingUp size={20} /> Studying Progress: Stable
            </div>
          </div>

          <div className={`card ${attStatus.bg} border-${attStatus.color.replace('text-', '')}`}>
            <div className="card-title opacity-60">{t('attendance')}</div>
            <h4 className={`text-4xl font-black ${attStatus.color} mt-2 underline`}>
              {child.attendance}%
            </h4>
            <p className="mt-auto text-[12px] font-bold uppercase tracking-tight text-ink">Regularity Status</p>
          </div>

          <div className="card border-crimson border-l-8 bg-red-50">
            <div className="card-title !text-crimson">{t('weakSubject')}</div>
            <p className="text-3xl font-black text-ink mt-1">{t(weakSubject[0])}</p>
            <p className="text-xs text-text-slate mt-4 font-medium leading-relaxed">{t(`suggestions_${weakSubject[0]}`)}</p>
          </div>

          <div className="card col-span-1 md:col-span-4 border-emerald-deep bg-white">
            <div className="card-title">{t('alerts')} & Notices</div>
            <div className="space-y-4 pt-2">
              {child.attendance < 75 ? (
                <div className="p-5 bg-red-50 text-crimson rounded-2xl flex gap-4 ring-1 ring-inset ring-red-100 italic">
                  <AlertCircle size={28} className="shrink-0" />
                  <p className="font-bold">"Low attendance this week. Please check with the school for missed classes."</p>
                </div>
              ) : (
                <div className="p-5 bg-emerald-soft text-emerald-deep rounded-2xl flex gap-4 ring-1 ring-inset ring-emerald-100">
                  <Trophy size={28} className="shrink-0" />
                  <p className="font-bold">"Everything looks great! Ramesh is showing consistent growth this term."</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${isLowBandwidth ? 'low-bandwidth' : ''}`}>
      {!user ? (
        <AuthScreen />
      ) : (
        <>
          <Navbar />
          <main className="px-4 py-8">
            <AnimatePresence mode="wait">
              {!role ? (
                <motion.div key="selector" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-4xl mx-auto space-y-12 py-10">
                  <div className="text-center space-y-4">
                    <div className="inline-block bg-emerald-100 text-emerald-700 px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider">{t('selectRole')}</div>
                    <h1 className="text-5xl font-black text-slate-900 tracking-tight">{t('title')}</h1>
                    <p className="text-slate-500 max-w-md mx-auto">{t('subtitle')}</p>
                  </div>

                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
                    <RoleCard type="student" icon={User} color="bg-emerald-deep" title={t('student')} desc={t('studentDesc')} />
                    <RoleCard type="teacher" icon={Users} color="bg-blue-500" title={t('teacher')} desc={t('teacherDesc')} />
                    <RoleCard type="parent" icon={Heart} color="bg-rose-500" title={t('parent')} desc={t('parentDesc')} />
                  </div>
                </motion.div>
              ) : (
                <motion.div key="dash" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
                  <div className="max-w-6xl mx-auto mb-4">
                    <button onClick={() => setRole(null)} className="flex items-center gap-2 text-slate-400 font-bold hover:text-emerald-600 transition-colors">
                      <ChevronRight size={16} className="rotate-180" /> {t('back')}
                    </button>
                  </div>
                  {role === 'student' && <StudentDashboard />}
                  {role === 'teacher' && <TeacherDashboard />}
                  {role === 'parent' && <ParentDashboard />}
                </motion.div>
              )}
            </AnimatePresence>
          </main>
          <Chatbot />
        </>
      )}
    </div>
  );
}
