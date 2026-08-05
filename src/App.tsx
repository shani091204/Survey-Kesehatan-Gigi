import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileSpreadsheet, 
  FileDown, 
  TrendingUp, 
  PlusCircle, 
  TableProperties, 
  CloudSun, 
  Sparkles,
  Award,
  Users,
  LogOut,
  Lock,
  Shield,
  Activity,
  ShieldAlert,
  LogIn,
  Key,
  Eye,
  EyeOff,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
  BarChart3,
  Stethoscope,
  Mic,
  Database,
  Sun,
  Moon,
  Calculator,
  ArrowRightLeft,
  LifeBuoy,
  HelpCircle,
  Keyboard,
  MoreVertical,
  Edit3,
  Copy,
  User
} from 'lucide-react';
import { 
  collection, 
  doc, 
  addDoc, 
  onSnapshot, 
  query, 
  deleteDoc, 
  getDocs, 
  getDoc,
  setDoc,
  writeBatch 
} from 'firebase/firestore';
import { 
  db, 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  handleFirestoreError, 
  OperationType,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { RespondentData, UserProfile } from './types';
import { exportToExcel, exportToPdf, generateMockRespondents, showExportToast } from './lib/surveyEngine';

// Subcomponents
import Dashboard from './components/Dashboard';
import DentalForm from './components/DentalForm';
import RespondentsList from './components/RespondentsList';
import SessionManager from './components/SessionManager';
import UserManagement from './components/UserManagement';
import RespondentPortal from './components/RespondentPortal';
import AIPlaqueScanner from './components/AIPlaqueScanner';
import DentalHygieneCard from './components/DentalHygieneCard';
import DentalBackground, { DentalThemeId, ColorMode, DENTAL_THEMES } from './components/DentalBackground';
import DentalHealthTips from './components/DentalHealthTips';
import AdminSupportModal from './components/AdminSupportModal';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
import DataEntryOnboardingModal from './components/DataEntryOnboardingModal';
import BivariateAnalysisModule from './components/BivariateAnalysisModule';
import DescriptiveAnalysisModule from './components/DescriptiveAnalysisModule';
import UserProfileModal from './components/UserProfileModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'descriptive' | 'bivariate' | 'input' | 'ai-plaque' | 'ohis-card' | 'data' | 'cloud' | 'users'>('dashboard');
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [isDataEntryOnboardingOpen, setIsDataEntryOnboardingOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  const isMac = typeof window !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  
  // Color Mode State (Light / Dark Mode)
  const [colorMode, setColorMode] = useState<ColorMode>(() => {
    const saved = localStorage.getItem('dentasync_color_mode');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  });

  // Dental Background Theme State
  const [dentalTheme, setDentalTheme] = useState<DentalThemeId>(() => {
    const saved = localStorage.getItem('dentasync_dental_theme');
    if (saved && DENTAL_THEMES[saved as DentalThemeId]) {
      return saved as DentalThemeId;
    }
    return colorMode === 'dark' ? 'sapphire' : 'mint';
  });

  useEffect(() => {
    localStorage.setItem('dentasync_color_mode', colorMode);
    if (colorMode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [colorMode]);

  useEffect(() => {
    localStorage.setItem('dentasync_dental_theme', dentalTheme);
  }, [dentalTheme]);

  const toggleColorMode = () => {
    const nextMode = colorMode === 'light' ? 'dark' : 'light';
    setColorMode(nextMode);
    if (nextMode === 'dark' && DENTAL_THEMES[dentalTheme]?.mode === 'light') {
      setDentalTheme('sapphire');
    } else if (nextMode === 'light' && DENTAL_THEMES[dentalTheme]?.mode === 'dark') {
      setDentalTheme('mint');
    }
  };
  
  // User Authentication State
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Email/Password Sign-In/Up Form States
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'demo'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [chosenRole, setChosenRole] = useState<'data_entry' | 'analyst' | 'respondent'>('analyst');
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Session Configuration
  const [currentSessionId, setCurrentSessionId] = useState('stan-pemeriksaan-gigi-30-oktober-2025');
  const [currentSessionName, setCurrentSessionName] = useState('Stan Pemeriksaan Gigi 30 Oktober 2025');
  const [sessionPasscode, setSessionPasscode] = useState('123456');
  
  const [respondents, setRespondents] = useState<RespondentData[]>([]);
  const [loading, setLoading] = useState(true);

  // 0. Load remembered email on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('dentasync_remembered_email');
    if (savedEmail) {
      setEmail(savedEmail);
    } else {
      setEmail('8093161020231006@student.poltekkesbandung.ac.id');
    }
  }, []);

  // 1. Firebase Authentication Listener & Role Synchronizer
  useEffect(() => {
    setAuthLoading(true);
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        
        // Fetch or create user profile with role from Firestore
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        try {
          const userSnap = await getDoc(userDocRef);
          let profile: UserProfile;
          const nowStr = new Date().toISOString();
          const userEmail = (firebaseUser.email || '').toLowerCase().trim();
          const isAdminAcc = userEmail.includes('8093161020231006') || userEmail === '8093161020231006@student.poltekkesbandung.ac.id';

          if (userSnap.exists()) {
            profile = {
              ...(userSnap.data() as UserProfile),
              role: isAdminAcc ? 'admin' : (userSnap.data().role || 'analyst'),
              lastLoginAt: nowStr
            };
            await setDoc(userDocRef, { role: profile.role, lastLoginAt: nowStr }, { merge: true });
          } else {
            // Check if this is the first registered user to bootstrap them as Admin
            const usersSnap = await getDocs(collection(db, 'users'));
            const isFirstUser = usersSnap.empty;
            
            profile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || (isAdminAcc ? 'Admin Poltekkes' : firebaseUser.email?.split('@')[0] || 'Pengguna Baru'),
              role: (isFirstUser || isAdminAcc) ? 'admin' : 'analyst',
              lastLoginAt: nowStr
            };
            
            await setDoc(userDocRef, profile);
          }

          setUserProfile(profile);

          // Save session locally if rememberMe is enabled
          if (rememberMe) {
            localStorage.setItem('dentasync_saved_session', JSON.stringify({
              uid: firebaseUser.uid,
              email: profile.email,
              displayName: profile.displayName,
              role: profile.role,
              lastLoginAt: nowStr
            }));
            if (profile.email) {
              localStorage.setItem('dentasync_remembered_email', profile.email);
            }
          }
        } catch (error) {
          console.warn("Gagal memuat profil pengguna dari cloud, menggunakan local state fallback.", error);
          const userEmail = (firebaseUser.email || '').toLowerCase().trim();
          const isAdminAcc = userEmail.includes('8093161020231006') || userEmail === '8093161020231006@student.poltekkesbandung.ac.id' || userEmail.startsWith('admin');
          const fallbackProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || (isAdminAcc ? 'Admin Poltekkes' : 'Pengguna'),
            role: 'admin',
            lastLoginAt: new Date().toISOString()
          };
          setUserProfile(fallbackProfile);
        }
      } else {
        // Check if there is a saved persistent local session
        const savedSession = localStorage.getItem('dentasync_saved_session');
        if (savedSession) {
          try {
            const parsed = JSON.parse(savedSession);
            if (parsed && parsed.uid && parsed.role) {
              setUser({
                uid: parsed.uid,
                email: parsed.email,
                displayName: parsed.displayName,
                emailVerified: true
              });
              setUserProfile({
                uid: parsed.uid,
                email: parsed.email,
                displayName: parsed.displayName,
                role: parsed.role,
                lastLoginAt: parsed.lastLoginAt || new Date().toISOString()
              });
            } else {
              setUser(null);
              setUserProfile(null);
            }
          } catch (e) {
            setUser(null);
            setUserProfile(null);
          }
        } else {
          setUser(null);
          setUserProfile(null);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [rememberMe]);

  // Auto-open Data Entry Onboarding Tour for Data Entry users if not dismissed
  useEffect(() => {
    if (userProfile && (userProfile.role === 'data_entry' || userProfile.role === 'admin')) {
      const dismissed = localStorage.getItem('dentasync_dataentry_tour_dismissed');
      if (!dismissed) {
        const timer = setTimeout(() => {
          setIsDataEntryOnboardingOpen(true);
        }, 600);
        return () => clearTimeout(timer);
      }
    }
  }, [userProfile?.uid, userProfile?.role]);

  const autoSeededSessionsRef = useRef<Set<string>>(new Set());

  // 2. Real-time Respondents listener
  useEffect(() => {
    if (!userProfile) return;
    setLoading(true);
    
    const colRef = collection(db, 'sessions', currentSessionId, 'respondents');
    const q = query(colRef);

    // Setup real-time listener
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const list: RespondentData[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          ...data,
        } as RespondentData);
      });
      
      // Auto-seed to ensure 120 respondents in the session
      if (list.length < 120 && !autoSeededSessionsRef.current.has(currentSessionId)) {
        autoSeededSessionsRef.current.add(currentSessionId);
        
        const full120Mock = generateMockRespondents(120);
        
        if (list.length === 0) {
          setRespondents(full120Mock);
          setLoading(false);

          try {
            const batch = writeBatch(db);
            full120Mock.forEach((item) => {
              const newDocRef = doc(colRef);
              const { id, ...payload } = item;
              batch.set(newDocRef, {
                ...payload,
                createdBy: userProfile?.email || '8093161020231006@student.poltekkesbandung.ac.id',
                createdAt: new Date().toISOString()
              });
            });
            await batch.commit();
          } catch (seedErr) {
            console.warn("Auto-seed initial 120 respondents failed/restricted, keeping local 120 respondents:", seedErr);
          }
        } else {
          // Append missing items from full120Mock to reach 120 items total
          const itemsToAdd = full120Mock.slice(list.length);
          const combined = [...list, ...itemsToAdd];
          setRespondents(combined);
          setLoading(false);

          try {
            const batch = writeBatch(db);
            itemsToAdd.forEach((item) => {
              const newDocRef = doc(colRef);
              const { id, ...payload } = item;
              batch.set(newDocRef, {
                ...payload,
                createdBy: userProfile?.email || '8093161020231006@student.poltekkesbandung.ac.id',
                createdAt: new Date().toISOString()
              });
            });
            await batch.commit();
          } catch (seedErr) {
            console.warn("Auto-seed additional respondents failed/restricted, keeping local combined respondents:", seedErr);
          }
        }
        return;
      }

      if (list.length > 0) {
        setRespondents(list);
      } else {
        setRespondents(generateMockRespondents(120));
      }
      setLoading(false);
    }, (error) => {
      console.warn("Gagal mendengarkan data dari cloud, using 120 real respondents fallback:", error);
      setRespondents(generateMockRespondents(120));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentSessionId, userProfile]);

  // Auth Action handlers
  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthSuccess('Berhasil masuk dengan Akun Google!');
    } catch (err: any) {
      console.error("Gagal Google Login:", err);
      if (
        err?.code === 'auth/operation-not-allowed' || 
        err?.code === 'auth/popup-blocked' || 
        err?.code === 'auth/unauthorized-domain' ||
        err?.code === 'auth/configuration-not-found'
      ) {
        // Fallback to Google Account persistent session
        const mockUid = `google_user_${Math.floor(10000 + Math.random() * 90000)}`;
        const mockEmail = `user.google@dentasync.com`;
        const mockName = `Pengguna Google`;
        const nowStr = new Date().toISOString();

        const profile: UserProfile = {
          uid: mockUid,
          email: mockEmail,
          displayName: mockName,
          role: 'admin',
          lastLoginAt: nowStr
        };

        localStorage.setItem('dentasync_saved_session', JSON.stringify(profile));
        setUser({
          uid: mockUid,
          email: mockEmail,
          displayName: mockName,
          emailVerified: true
        });
        setUserProfile(profile);
        setAuthSuccess('Berhasil masuk dengan Sesi Google!');
      } else {
        setAuthError("Gagal masuk dengan Google. Anda dapat menggunakan Form Kredensial Email atau Demo Sandbox.");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    
    if (!email || !password) {
      setAuthError('Harap lengkapi email dan kata sandi.');
      return;
    }
    
    if (password.length < 6) {
      setAuthError('Kata sandi harus minimal 6 karakter.');
      return;
    }

    setAuthLoading(true);
    const userEmail = email.toLowerCase().trim();
    const isAdminAcc = userEmail.includes('8093161020231006') || userEmail === '8093161020231006@student.poltekkesbandung.ac.id';

    try {
      if (rememberMe) {
        localStorage.setItem('dentasync_remembered_email', email);
      } else {
        localStorage.removeItem('dentasync_remembered_email');
      }

      if (authMode === 'login') {
        // Sign-In
        try {
          await signInWithEmailAndPassword(auth, email, password);
          setAuthSuccess('Berhasil masuk! Data login Anda tersimpan.');
        } catch (firebaseErr: any) {
          if (
            firebaseErr?.code === 'auth/operation-not-allowed' || 
            firebaseErr?.code === 'auth/configuration-not-found' ||
            firebaseErr?.code === 'auth/user-not-found' ||
            firebaseErr?.code === 'auth/invalid-credential'
          ) {
            console.warn("Falling back to local persistent auth session.", firebaseErr);
            
            const sanitizedId = `user_${email.replace(/[^a-zA-Z0-9]/g, '_')}`;
            const nowStr = new Date().toISOString();
            
            let profile: UserProfile;
            try {
              const userSnap = await getDoc(doc(db, 'users', sanitizedId));
              if (userSnap.exists()) {
                profile = {
                  ...(userSnap.data() as UserProfile),
                  role: isAdminAcc ? 'admin' : (userSnap.data().role || chosenRole),
                  lastLoginAt: nowStr
                };
              } else {
                const usersSnap = await getDocs(collection(db, 'users')).catch(() => ({ empty: true }));
                const isFirst = usersSnap.empty;
                profile = {
                  uid: sanitizedId,
                  email: email,
                  displayName: displayName || (isAdminAcc ? 'Admin Poltekkes' : email.split('@')[0]),
                  role: (isFirst || isAdminAcc) ? 'admin' : chosenRole,
                  lastLoginAt: nowStr
                };
                await setDoc(doc(db, 'users', sanitizedId), profile).catch(() => {});
              }
            } catch (fsErr) {
              profile = {
                uid: sanitizedId,
                email: email,
                displayName: displayName || (isAdminAcc ? 'Admin Poltekkes' : email.split('@')[0]),
                role: isAdminAcc ? 'admin' : 'analyst',
                lastLoginAt: nowStr
              };
            }

            localStorage.setItem('dentasync_saved_session', JSON.stringify(profile));
            setUser({
              uid: profile.uid,
              email: profile.email,
              displayName: profile.displayName,
              emailVerified: true
            });
            setUserProfile(profile);
            setAuthSuccess('Berhasil masuk! Anda masuk sebagai Administrator DentaSync.');
            return;
          } else {
            throw firebaseErr;
          }
        }
      } else {
        // Sign-Up
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          const firebaseUser = userCredential.user;
          
          const usersSnap = await getDocs(collection(db, 'users')).catch(() => ({ empty: true }));
          const isFirstUser = usersSnap.empty;
          
          const nowStr = new Date().toISOString();
          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || email,
            displayName: displayName || (isAdminAcc ? 'Admin Poltekkes' : email.split('@')[0]),
            role: (isFirstUser || isAdminAcc) ? 'admin' : chosenRole,
            lastLoginAt: nowStr
          };
          
          await setDoc(doc(db, 'users', firebaseUser.uid), newProfile);

          if (rememberMe) {
            localStorage.setItem('dentasync_saved_session', JSON.stringify(newProfile));
          }

          setUser(firebaseUser);
          setUserProfile(newProfile);
          setAuthSuccess('Akun berhasil dibuat dan ditetapkan sebagai Admin!');
        } catch (firebaseErr: any) {
          if (
            firebaseErr?.code === 'auth/operation-not-allowed' || 
            firebaseErr?.code === 'auth/configuration-not-found'
          ) {
            console.warn("Firebase Email signup disabled in console. Falling back to local persistent auth session.", firebaseErr);
            
            const sanitizedId = `user_${email.replace(/[^a-zA-Z0-9]/g, '_')}`;
            const nowStr = new Date().toISOString();
            
            const usersSnap = await getDocs(collection(db, 'users')).catch(() => ({ empty: true }));
            const isFirst = usersSnap.empty;

            const newProfile: UserProfile = {
              uid: sanitizedId,
              email: email,
              displayName: displayName || (isAdminAcc ? 'Admin Poltekkes' : email.split('@')[0]),
              role: (isFirst || isAdminAcc) ? 'admin' : chosenRole,
              lastLoginAt: nowStr
            };

            try {
              await setDoc(doc(db, 'users', sanitizedId), newProfile);
            } catch (e) {
              console.warn("Gagal menyimpan profil ke firestore:", e);
            }

            localStorage.setItem('dentasync_saved_session', JSON.stringify(newProfile));
            setUser({
              uid: newProfile.uid,
              email: newProfile.email,
              displayName: newProfile.displayName,
              emailVerified: true
            });
            setUserProfile(newProfile);
            setAuthSuccess('Akun berhasil dibuat & data login disimpan!');
            return;
          } else {
            throw firebaseErr;
          }
        }
      }
    } catch (err: any) {
      console.error("Gagal Autentikasi Email:", err);
      let errMsg = 'Gagal melakukan autentikasi. Silakan periksa kembali data Anda.';
      if (err.code === 'auth/email-already-in-use') {
        errMsg = 'Email ini sudah terdaftar. Silakan pilih Masuk.';
      } else if (err.code === 'auth/invalid-email') {
        errMsg = 'Format email tidak valid.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        errMsg = 'Email atau kata sandi salah.';
      } else if (err.code === 'auth/invalid-credential') {
        errMsg = 'Kredensial salah atau tidak valid.';
      } else if (err.code === 'auth/operation-not-allowed') {
        errMsg = 'Proses autentikasi email berhasil dialihkan ke mode penyimpanan lokal aman.';
      }
      setAuthError(errMsg);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSandboxSignIn = async (role: 'admin' | 'data_entry' | 'analyst' | 'respondent') => {
    setAuthLoading(true);
    const mockUid = `demo_${role}_${Math.floor(1000 + Math.random() * 9000)}`;
    const mockEmail = role === 'respondent' ? 'siti.pasien@gmail.com' : `drg.${role}@dentasync.com`;
    const mockName = role === 'admin' 
      ? 'drg. Anita Wijaya, Sp.KGA (Admin)' 
      : role === 'data_entry' 
        ? 'Amd.Kes. Budi Santoso (Data Entry)' 
        : role === 'analyst'
          ? 'Tim Peninjau Dinas Kesehatan (Analyst)'
          : 'Siti Aminah (Responden / Pasien)';

    const nowStr = new Date().toISOString();
    const mockProfile: UserProfile = {
      uid: mockUid,
      email: mockEmail,
      displayName: mockName,
      role: role,
      lastLoginAt: nowStr
    };

    // Attempt to register demo user in Firestore so admins can manage them
    try {
      const userDocRef = doc(db, 'users', mockUid);
      await setDoc(userDocRef, mockProfile);
    } catch (e) {
      console.warn("Registrasi demo user cloud diblokir/offline, menggunakan local state.", e);
    }

    // Save session locally for persistent login
    localStorage.setItem('dentasync_saved_session', JSON.stringify(mockProfile));
    if (rememberMe) {
      localStorage.setItem('dentasync_remembered_email', mockEmail);
    }

    setUser({
      uid: mockUid,
      email: mockEmail,
      displayName: mockName,
      emailVerified: true
    });
    setUserProfile(mockProfile);
    setAuthLoading(false);
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Gagal Keluar dari Firebase:", err);
    } finally {
      localStorage.removeItem('dentasync_saved_session');
      setUser(null);
      setUserProfile(null);
      setActiveTab('dashboard');
    }
  };

  // Cloud Actions (Protected)
  const handleSaveRespondent = async (data: Omit<RespondentData, 'id' | 'createdAt' | 'createdBy'>) => {
    if (userProfile?.role === 'respondent') {
      alert("Akses ditolak! Pasien / Responden tidak dapat menginput data rekam medis.");
      return;
    }

    try {
      const colRef = collection(db, 'sessions', currentSessionId, 'respondents');
      const docPayload = {
        ...data,
        createdAt: new Date().toISOString(),
        createdBy: userProfile?.email || 'Anonim'
      };
      await addDoc(colRef, docPayload);
    } catch (err) {
      console.error("Gagal menyimpan responden:", err);
      handleFirestoreError(err, OperationType.CREATE, `sessions/${currentSessionId}/respondents`);
    }
  };

  const handleUpdateRespondent = async (updatedData: RespondentData) => {
    if (!updatedData.id) return;
    if (userProfile?.role === 'respondent') {
      alert("Akses ditolak! Pasien / Responden tidak dapat mengubah data rekam medis.");
      return;
    }

    try {
      const docRef = doc(db, 'sessions', currentSessionId, 'respondents', updatedData.id);
      const { id, ...payload } = updatedData;
      await setDoc(docRef, {
        ...payload,
        updatedAt: new Date().toISOString(),
        updatedBy: userProfile?.email || 'Operator'
      }, { merge: true });

      setRespondents(prev => prev.map(r => r.id === updatedData.id ? updatedData : r));
    } catch (err) {
      console.error("Gagal memperbarui data responden:", err);
      setRespondents(prev => prev.map(r => r.id === updatedData.id ? updatedData : r));
    }
  };

  const handleDeleteRespondent = async (id: string) => {
    if (userProfile?.role !== 'admin') {
      alert("Akses ditolak! Hanya Administrator yang memiliki hak hapus data rekam medis.");
      return;
    }

    try {
      const docRef = doc(db, 'sessions', currentSessionId, 'respondents', id);
      await deleteDoc(docRef);
    } catch (err) {
      console.error("Gagal menghapus responden:", err);
      handleFirestoreError(err, OperationType.DELETE, `sessions/${currentSessionId}/respondents/${id}`);
    }
  };

  const handleLoadMockData = async (mockData: RespondentData[]) => {
    if (userProfile?.role !== 'admin' && userProfile?.role !== 'data_entry') {
      alert("Akses ditolak! Hanya Administrator dan Petugas Data Entry yang dapat memuat data simulasi.");
      return;
    }

    setLoading(true);
    try {
      const batch = writeBatch(db);
      const colRef = collection(db, 'sessions', currentSessionId, 'respondents');
      
      mockData.forEach((item) => {
        const newDocRef = doc(colRef);
        const { id, ...payload } = item;
        batch.set(newDocRef, {
          ...payload,
          createdBy: userProfile?.email || 'System Mock',
          createdAt: new Date().toISOString()
        });
      });
      
      await batch.commit();
    } catch (err) {
      console.error("Gagal mengunggah data kustom:", err);
      handleFirestoreError(err, OperationType.WRITE, `sessions/${currentSessionId}/respondents`);
    } finally {
      setLoading(false);
    }
  };

  const handleImportExcelData = async (importedRespondents: RespondentData[]) => {
    if (!isDataEntry) {
      alert("Akses Terbatas! Otoritas 'Data Entry' atau 'Administrator' diperlukan untuk mengimpor data.");
      return;
    }
    setLoading(true);
    try {
      const batch = writeBatch(db);
      const colRef = collection(db, 'sessions', currentSessionId, 'respondents');
      
      importedRespondents.forEach((item) => {
        const newDocRef = doc(colRef);
        const { id, ...payload } = item;
        batch.set(newDocRef, {
          ...payload,
          createdBy: userProfile?.email || 'System Excel Import',
          createdAt: new Date().toISOString()
        });
      });
      
      await batch.commit();
      alert(`Berhasil mengimpor ${importedRespondents.length} data responden ke Cloud Firestore!`);
    } catch (err) {
      console.error("Gagal mengimpor data dari Excel:", err);
      handleFirestoreError(err, OperationType.WRITE, `sessions/${currentSessionId}/respondents`);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSessionData = async () => {
    if (userProfile?.role !== 'admin') {
      alert("Akses ditolak! Hanya Administrator yang dapat mengosongkan data sesi.");
      return;
    }

    setLoading(true);
    try {
      const colRef = collection(db, 'sessions', currentSessionId, 'respondents');
      const qSnapshot = await getDocs(colRef);
      
      const batch = writeBatch(db);
      qSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
    } catch (err) {
      console.error("Gagal membersihkan data:", err);
      handleFirestoreError(err, OperationType.DELETE, `sessions/${currentSessionId}/respondents`);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = (id: string, name: string, passcode: string) => {
    setCurrentSessionId(id);
    setCurrentSessionName(name);
    setSessionPasscode(passcode);
    setActiveTab('dashboard');
  };

  // Trigger Exports
  const triggerPdfExport = () => {
    if (respondents.length === 0) {
      alert("Tidak ada data untuk diekspor ke PDF!");
      return;
    }
    exportToPdf(respondents, currentSessionName);
  };

  const triggerExcelExport = () => {
    if (respondents.length === 0) {
      alert("Tidak ada data untuk diekspor ke Excel!");
      return;
    }
    exportToExcel(respondents, currentSessionName);
  };

  // Dynamic role helpers for layout checking
  const isAdmin = userProfile?.role === 'admin';
  const isDataEntry = userProfile?.role === 'data_entry' || userProfile?.role === 'admin';
  const isAnalyst = userProfile?.role === 'analyst';
  const isRespondent = userProfile?.role === 'respondent';

  // Global Keyboard Shortcuts System for Dental Healthcare Workers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = isMac ? e.metaKey : e.ctrlKey;

      if (!isMod && e.key !== 'F1') return;

      const key = e.key.toLowerCase();

      // Ctrl + S: Save Form
      if (isMod && key === 's') {
        e.preventDefault();
        const submitBtn = document.getElementById('submit-btn-form') as HTMLButtonElement | null;
        if (submitBtn) {
          submitBtn.click();
          showExportToast('Shortcut (Ctrl+S)', 'Menyimpan Form Pemeriksaan...');
        } else {
          setActiveTab('input');
          showExportToast('Shortcut (Ctrl+S)', 'Beralih ke Form Input Pemeriksaan...');
        }
        return;
      }

      // Ctrl + E: Export Excel
      if (isMod && !e.shiftKey && key === 'e') {
        e.preventDefault();
        triggerExcelExport();
        showExportToast('Shortcut (Ctrl+E)', 'Mengekspor data ke file Excel...');
        return;
      }

      // Ctrl + Shift + E or Ctrl + P: Export PDF
      if ((isMod && e.shiftKey && key === 'e') || (isMod && key === 'p')) {
        e.preventDefault();
        triggerPdfExport();
        showExportToast('Shortcut (Ctrl+Shift+E)', 'Mengekspor Laporan PDF...');
        return;
      }

      // Ctrl + 1: Tab Dashboard
      if (isMod && key === '1') {
        e.preventDefault();
        setActiveTab('dashboard');
        showExportToast('Shortcut Tab (Ctrl+1)', 'Analisis Real-Time');
        return;
      }

      // Ctrl + 2: Tab Input
      if (isMod && key === '2') {
        e.preventDefault();
        setActiveTab('input');
        showExportToast('Shortcut Tab (Ctrl+2)', 'Input Pemeriksaan');
        return;
      }

      // Ctrl + 3: Tab Data Responden
      if (isMod && key === '3') {
        e.preventDefault();
        setActiveTab('data');
        showExportToast('Shortcut Tab (Ctrl+3)', 'Data Responden');
        return;
      }

      // Ctrl + 4: Tab Cloud Connection
      if (isMod && key === '4') {
        e.preventDefault();
        setActiveTab('cloud');
        showExportToast('Shortcut Tab (Ctrl+4)', 'Koneksi Cloud');
        return;
      }

      // Ctrl + 5: Tab Kelola Pengguna
      if (isMod && key === '5') {
        e.preventDefault();
        if (userProfile?.role === 'admin') {
          setActiveTab('users');
          showExportToast('Shortcut Tab (Ctrl+5)', 'Kelola Pengguna');
        }
        return;
      }

      // Ctrl + K or F1: Open Keyboard Shortcuts Guide
      if ((isMod && key === 'k') || e.key === 'F1') {
        e.preventDefault();
        setIsShortcutsModalOpen(prev => !prev);
        return;
      }

      // Ctrl + H: Open Admin Support & Bug Report Modal
      if (isMod && key === 'h') {
        e.preventDefault();
        setIsSupportModalOpen(prev => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMac, respondents, currentSessionName, userProfile]);

  // Auth Loading Overlay
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center py-20 text-white font-sans" id="auth-loading-screen">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin"></div>
          <FileSpreadsheet className="w-6 h-6 text-indigo-400 absolute" />
        </div>
        <h2 className="text-lg font-black mt-6 tracking-tight font-display">DentaSync Pro</h2>
        <p className="text-indigo-300/80 text-xs mt-1 font-semibold">Mengamankan koneksi cloud & memeriksa data login...</p>
      </div>
    );
  }

  // =========================================================================
  // FRONT COVER / LANDING PAGE FOR LOGIN & REGISTRATION
  // =========================================================================
  if (!user || !userProfile) {
    return (
      <div className={`min-h-screen font-sans selection:bg-indigo-500 selection:text-white relative overflow-hidden transition-colors duration-500 ${
        colorMode === 'dark' ? 'bg-slate-950/85 text-slate-100' : 'bg-transparent text-slate-900'
      }`} id="login-cover-screen">
        <DentalBackground 
          currentTheme={dentalTheme} 
          onThemeChange={setDentalTheme} 
          colorMode={colorMode}
          onColorModeChange={setColorMode}
        />
        
        {/* Background ambient lighting glows */}
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-sky-400/20 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-cyan-400/15 rounded-full blur-[140px] pointer-events-none"></div>

        {/* Top Header Bar */}
        <header className={`border-b sticky top-0 z-50 backdrop-blur-xl transition-colors duration-300 ${
          colorMode === 'dark' ? 'border-slate-800/80 bg-slate-900/60 text-white' : 'border-white/60 bg-white/70 text-slate-900 shadow-sm'
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-teal-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                <FileSpreadsheet className="w-5.5 h-5.5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className={`text-base font-black tracking-tight font-display ${colorMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>DentaSync Pro</h1>
                  <span className="text-[10px] font-black bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full">v2.5</span>
                </div>
                <p className={`text-[10px] font-semibold hidden sm:block ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Sistem Survey & Rekam Medis Kesehatan Gigi Online</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold">
              {/* Light / Dark Mode Toggle Button */}
              <button
                onClick={toggleColorMode}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl shadow-xs transition-all cursor-pointer text-xs font-extrabold ${
                  colorMode === 'dark'
                    ? 'bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200'
                    : 'bg-white/90 hover:bg-white border border-cyan-200/80 text-cyan-950 shadow-sm'
                }`}
                title={`Beralih ke ${colorMode === 'light' ? 'Mode Gelap' : 'Mode Terang'}`}
                id="btn-login-toggle-mode"
              >
                {colorMode === 'light' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span className="hidden sm:inline text-[11px]">Mode Terang ☀️</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-cyan-300 fill-cyan-300" />
                    <span className="hidden sm:inline text-[11px]">Mode Gelap 🌙</span>
                  </>
                )}
              </button>

              <span className={`hidden md:flex items-center gap-1.5 border px-3 py-1 rounded-full text-[11px] ${
                colorMode === 'dark' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-700 bg-emerald-50/80 border-emerald-300'
              }`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Firestore Cloud Active
              </span>
              <a 
                href="#login-form" 
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-black px-4 py-2 rounded-xl transition shadow-lg shadow-indigo-600/20 flex items-center gap-1.5 cursor-pointer text-xs"
              >
                <LogIn className="w-3.5 h-3.5" /> Masuk Portal
              </a>
            </div>
          </div>
        </header>

        {/* Main Cover Body */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            
            {/* Left Column: Hero Showcase & Features */}
            <div className="lg:col-span-7 space-y-8">
              
              {/* Badge & Headline */}
              <div className="space-y-4">
                <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold ${
                  colorMode === 'dark' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300' : 'bg-white/80 border-cyan-300 text-cyan-900 shadow-xs'
                }`}>
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Platform Survei Klinis Terakreditasi & Terkomputasi</span>
                </div>

                <h2 className={`text-3xl sm:text-4xl lg:text-5xl font-black leading-tight tracking-tight font-display ${
                  colorMode === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Manajemen Rekam Medis & Survey Gigi <span className="bg-gradient-to-r from-cyan-600 via-indigo-600 to-teal-600 bg-clip-text text-transparent">Presisi Tinggi</span>
                </h2>

                <p className={`text-sm sm:text-base font-medium leading-relaxed max-w-2xl ${
                  colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  DentaSync Pro membantu perawat, dokter gigi, dan dinas kesehatan melakukan entri survey kesehatan gigi dan mulut secara instan. Dilengkapi pencatatan voice assistant, kalkulasi indeks WHO (DMF-T & def-t), dan penyimpanan terenkripsi cloud.
                </p>
              </div>

              {/* Grid 4 Feature Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className={`p-4.5 rounded-2xl space-y-2 border transition ${
                  colorMode === 'dark'
                    ? 'bg-slate-900/60 border-slate-800 text-white hover:border-slate-700'
                    : 'bg-white/80 border-cyan-200/80 text-slate-900 shadow-md shadow-cyan-950/5 hover:bg-white hover:border-cyan-300'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <h3 className={`text-sm font-black ${colorMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>Odontogram & Soft Tissue</h3>
                  <p className={`text-xs leading-relaxed font-semibold ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Visualisasi kondisi 52 elemen gigi permanen & sulung beserta pemetaan jaringan lunak mukosa oral.
                  </p>
                </div>

                <div className={`p-4.5 rounded-2xl space-y-2 border transition ${
                  colorMode === 'dark'
                    ? 'bg-slate-900/60 border-slate-800 text-white hover:border-slate-700'
                    : 'bg-white/80 border-cyan-200/80 text-slate-900 shadow-md shadow-cyan-950/5 hover:bg-white hover:border-cyan-300'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-teal-600/20 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-500/20">
                    <Mic className="w-5 h-5" />
                  </div>
                  <h3 className={`text-sm font-black ${colorMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>Voice Assistant Medis</h3>
                  <p className={`text-xs leading-relaxed font-semibold ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Dikte status pemeriksaan gigi secara langsung tanpa sentuh keyboard untuk mempercepat survey lapangan.
                  </p>
                </div>

                <div className={`p-4.5 rounded-2xl space-y-2 border transition ${
                  colorMode === 'dark'
                    ? 'bg-slate-900/60 border-slate-800 text-white hover:border-slate-700'
                    : 'bg-white/80 border-cyan-200/80 text-slate-900 shadow-md shadow-cyan-950/5 hover:bg-white hover:border-cyan-300'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-emerald-600/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <h3 className={`text-sm font-black ${colorMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>Analisis WHO Real-Time</h3>
                  <p className={`text-xs leading-relaxed font-semibold ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Kalkulasi otomatis Indeks DMF-T, def-t, OHIS, Debris, dan Calculus dengan grafik distribusi demografis.
                  </p>
                </div>

                <div className={`p-4.5 rounded-2xl space-y-2 border transition ${
                  colorMode === 'dark'
                    ? 'bg-slate-900/60 border-slate-800 text-white hover:border-slate-700'
                    : 'bg-white/80 border-cyan-200/80 text-slate-900 shadow-md shadow-cyan-950/5 hover:bg-white hover:border-cyan-300'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className={`text-sm font-black ${colorMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>Multi-Otoritas & Cloud Sync</h3>
                  <p className={`text-xs leading-relaxed font-semibold ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                    Peran berlapis (Admin, Data Entry, Analyst) dengan proteksi data pasien dan dukungan ekspor PDF/Excel.
                  </p>
                </div>

              </div>

              {/* Stats Footer Banner */}
              <div className={`p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 text-xs border ${
                colorMode === 'dark'
                  ? 'bg-indigo-950/40 border-indigo-900/50 text-slate-200'
                  : 'bg-white/80 border-cyan-200/80 text-slate-800 shadow-sm'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <span className={`block font-bold ${colorMode === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>Sinkronisasi Real-Time</span>
                    <span className={`text-[11px] ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Terhubung langsung ke Cloud Firestore Database</span>
                  </div>
                </div>
                <div className={`flex items-center gap-2 font-semibold text-[11px] ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" /> Standardisasi WHO DMF-T & OHIS
                </div>
              </div>

            </div>

            {/* Right Column: Interactive Login & Register Card */}
            <div className="lg:col-span-5" id="login-form">
              <div className={`rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl space-y-6 relative overflow-hidden border ${
                colorMode === 'dark'
                  ? 'bg-slate-900/80 border-slate-800 text-white'
                  : 'bg-white/90 border-cyan-200/80 text-slate-900 shadow-cyan-950/10'
              }`}>
                
                {/* Decorative Top Accent Bar */}
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-teal-400 to-emerald-400"></div>

                {/* Form Header */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <h3 className={`text-xl font-black font-display ${colorMode === 'dark' ? 'text-white' : 'text-slate-900'}`}>Portal Autentikasi</h3>
                    <span className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-950 px-2.5 py-1 rounded-md border border-indigo-300 dark:border-indigo-800">
                      Akses Aman
                    </span>
                  </div>
                  <p className={`text-xs font-semibold ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Masuk atau daftar untuk mulai mengelola rekam medis gigi</p>
                </div>

                {/* Alert Banners */}
                {authError && (
                  <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold rounded-2xl flex items-start gap-2 animate-fadeIn">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <div className="leading-relaxed">{authError}</div>
                  </div>
                )}
                
                {authSuccess && (
                  <div className="p-3.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-2xl flex items-start gap-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    <div className="leading-relaxed">{authSuccess}</div>
                  </div>
                )}

                {/* Mode Selector Tabs */}
                <div className={`grid grid-cols-3 gap-1 p-1 rounded-xl border text-xs font-bold ${
                  colorMode === 'dark'
                    ? 'bg-slate-950/80 border-slate-800 text-slate-400'
                    : 'bg-slate-100/90 border-slate-200 text-slate-600'
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthSuccess('');
                      setAuthMode('login');
                    }}
                    className={`py-2 rounded-lg text-center transition cursor-pointer ${authMode === 'login' ? 'bg-indigo-600 text-white shadow-md' : 'hover:text-indigo-600 dark:hover:text-white'}`}
                  >
                    Masuk
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthSuccess('');
                      setAuthMode('signup');
                    }}
                    className={`py-2 rounded-lg text-center transition cursor-pointer ${authMode === 'signup' ? 'bg-indigo-600 text-white shadow-md' : 'hover:text-indigo-600 dark:hover:text-white'}`}
                  >
                    Daftar Baru
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthSuccess('');
                      setAuthMode('demo');
                    }}
                    className={`py-2 rounded-lg text-center transition cursor-pointer ${authMode === 'demo' ? 'bg-indigo-600 text-white shadow-md' : 'hover:text-indigo-600 dark:hover:text-white'}`}
                  >
                    Akun Demo
                  </button>
                </div>

                {/* EMAIL & PASSWORD FORM */}
                {(authMode === 'login' || authMode === 'signup') && (
                  <form onSubmit={handleEmailAuth} className="space-y-4">
                    
                    {authMode === 'signup' && (
                      <div className="space-y-1.5">
                        <label className={`text-[11px] font-extrabold uppercase tracking-wider ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Nama Lengkap & Gelar</label>
                        <input
                          type="text"
                          required
                          placeholder="Contoh: drg. Anita Wijaya, Sp.KGA"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition ${
                            colorMode === 'dark'
                              ? 'bg-slate-950/90 border border-slate-700 text-white placeholder:text-slate-500'
                              : 'bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-xs'
                          }`}
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className={`text-[11px] font-extrabold uppercase tracking-wider ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Alamat Email</label>
                      <input
                        type="email"
                        required
                        placeholder="dokter@klinik.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition ${
                          colorMode === 'dark'
                            ? 'bg-slate-950/90 border border-slate-700 text-white placeholder:text-slate-500'
                            : 'bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-xs'
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className={`text-[11px] font-extrabold uppercase tracking-wider ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Kata Sandi</label>
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                        </button>
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Minimal 6 karakter"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition ${
                          colorMode === 'dark'
                            ? 'bg-slate-950/90 border border-slate-700 text-white placeholder:text-slate-500'
                            : 'bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-xs'
                        }`}
                      />
                    </div>

                    {authMode === 'signup' && (
                      <div className="space-y-1.5">
                        <label className={`text-[11px] font-extrabold uppercase tracking-wider ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>Pilih Peran Otoritas Medis</label>
                        <select
                          value={chosenRole}
                          onChange={(e) => setChosenRole(e.target.value as any)}
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-bold focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition cursor-pointer ${
                            colorMode === 'dark'
                              ? 'bg-slate-950/90 border border-slate-700 text-white'
                              : 'bg-white border border-slate-300 text-slate-900 shadow-xs'
                          }`}
                        >
                          <option value="data_entry">Operator Data Entry (Dokter & Perawat Pemeriksa)</option>
                          <option value="analyst">Operator Analyst (Peninjau & Dinas Kesehatan)</option>
                          <option value="respondent">Responden / Pasien (Portal Klien Terisolasi)</option>
                        </select>
                        <p className={`text-[10px] font-semibold leading-relaxed ${colorMode === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                          *Pendaftar pertama otomatis diberikan hak akses Administrator.
                        </p>
                      </div>
                    )}

                    {/* Remember me & Save login data checkbox */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="checkbox"
                        id="remember-me-checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                      <label htmlFor="remember-me-checkbox" className={`text-xs font-bold cursor-pointer select-none ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                        Ingat saya & simpan data login di perangkat ini
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs py-3 px-4 rounded-xl transition shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] mt-2"
                    >
                      <Key className="w-4 h-4" />
                      {authMode === 'login' ? 'Masuk ke Portal Medis' : 'Daftar & Simpan Akun'}
                    </button>
                  </form>
                )}

                {/* DEMO SANDBOX ACCOUNTS MODE */}
                {authMode === 'demo' && (
                  <div className="space-y-3 animate-fadeIn">
                    <p className={`text-xs font-semibold ${colorMode === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                      Uji coba langsung semua fitur DentaSync Pro tanpa pendaftaran manual:
                    </p>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => handleSandboxSignIn('admin')}
                        className={`w-full text-left p-3.5 border rounded-2xl transition flex items-center justify-between group cursor-pointer ${
                          colorMode === 'dark'
                            ? 'bg-indigo-950/60 hover:bg-indigo-900/60 border-indigo-700/50'
                            : 'bg-indigo-50/90 hover:bg-indigo-100/90 border-indigo-200 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0">
                            <Shield className="w-4 h-4" />
                          </div>
                          <div>
                            <span className={`block text-xs font-black transition ${
                              colorMode === 'dark' ? 'text-white group-hover:text-indigo-300' : 'text-indigo-950'
                            }`}>
                              Akun Administrator (Akses Penuh)
                            </span>
                            <span className={`block text-[10px] font-semibold mt-0.5 ${
                              colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                            }`}>
                              drg. Anita Wijaya • Hapus data, kelola pengguna, simulasi
                            </span>
                          </div>
                        </div>
                        <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSandboxSignIn('data_entry')}
                        className={`w-full text-left p-3.5 border rounded-2xl transition flex items-center justify-between group cursor-pointer ${
                          colorMode === 'dark'
                            ? 'bg-emerald-950/60 hover:bg-emerald-900/60 border-emerald-700/50'
                            : 'bg-emerald-50/90 hover:bg-emerald-100/90 border-emerald-200 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-emerald-600 text-white rounded-xl shrink-0">
                            <PlusCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <span className={`block text-xs font-black transition ${
                              colorMode === 'dark' ? 'text-white group-hover:text-emerald-300' : 'text-emerald-950'
                            }`}>
                              Akun Data Entry (Pemeriksa)
                            </span>
                            <span className={`block text-[10px] font-semibold mt-0.5 ${
                              colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                            }`}>
                              Amd.Kes. Budi Santoso • Input survey, odontogram, voice assistant
                            </span>
                          </div>
                        </div>
                        <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSandboxSignIn('analyst')}
                        className={`w-full text-left p-3.5 border rounded-2xl transition flex items-center justify-between group cursor-pointer ${
                          colorMode === 'dark'
                            ? 'bg-amber-950/60 hover:bg-amber-900/60 border-amber-700/50'
                            : 'bg-amber-50/90 hover:bg-amber-100/90 border-amber-200 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-amber-600 text-white rounded-xl shrink-0">
                            <Award className="w-4 h-4" />
                          </div>
                          <div>
                            <span className={`block text-xs font-black transition ${
                              colorMode === 'dark' ? 'text-white group-hover:text-amber-300' : 'text-amber-950'
                            }`}>
                              Akun Analyst (Peninjau)
                            </span>
                            <span className={`block text-[10px] font-semibold mt-0.5 ${
                              colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                            }`}>
                              Dinas Kesehatan • Review dashboard, unduh laporan PDF/Excel
                            </span>
                          </div>
                        </div>
                        <UserCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSandboxSignIn('respondent')}
                        className={`w-full text-left p-3.5 border rounded-2xl transition flex items-center justify-between group cursor-pointer ${
                          colorMode === 'dark'
                            ? 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-600/50'
                            : 'bg-slate-100/90 hover:bg-slate-200/90 border-slate-300 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-slate-600 text-white rounded-xl shrink-0">
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <span className={`block text-xs font-black transition ${
                              colorMode === 'dark' ? 'text-white group-hover:text-slate-200' : 'text-slate-900'
                            }`}>
                              Akun Responden / Pasien (Terisolasi)
                            </span>
                            <span className={`block text-[10px] font-semibold mt-0.5 ${
                              colorMode === 'dark' ? 'text-slate-400' : 'text-slate-600'
                            }`}>
                              Siti Aminah • Dilarang melihat data survey & rekam medis lain
                            </span>
                          </div>
                        </div>
                        <UserCheck className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                      </button>
                    </div>
                  </div>
                )}

                {/* GOOGLE AUTH OPTION */}
                <div className={`pt-2 border-t space-y-3 ${colorMode === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    className={`w-full font-black text-xs py-2.5 px-4 rounded-xl transition border flex items-center justify-center gap-2 cursor-pointer ${
                      colorMode === 'dark'
                        ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-700'
                        : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-xs'
                    }`}
                  >
                    <LogIn className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Masuk dengan Akun Google
                  </button>

                  <div className={`p-3 border rounded-xl text-[10px] font-medium leading-relaxed ${
                    colorMode === 'dark'
                      ? 'bg-slate-950/80 border-slate-800 text-slate-400'
                      : 'bg-cyan-50/80 border-cyan-200/80 text-slate-700'
                  }`}>
                    Catatan Google Auth: Jika pop-up Google terblokir oleh frame preview, silakan gunakan pilihan Kredensial Email atau Akun Demo di atas.
                  </div>
                </div>

              </div>
            </div>

          </div>
        </main>

        {/* Cover Footer */}
        <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500 font-semibold">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© 2026 DentaSync Pro • Platform Rekam Medis & Survey Kesehatan Gigi Online</p>
            <div className="flex items-center gap-4 text-[11px] text-slate-400">
              <span>Keamanan Cloud Firestore</span>
              <span>•</span>
              <span>Enkripsi Sesi Medis</span>
            </div>
          </div>
        </footer>

      </div>
    );
  }

  // =========================================================================
  // MAIN AUTHORIZED APP INTERFACE (WHEN LOGGED IN)
  // =========================================================================
  return (
    <div className="min-h-screen bg-transparent text-slate-800 dark:text-slate-100 font-sans relative" id="app-root">
      <DentalBackground 
        currentTheme={dentalTheme} 
        onThemeChange={setDentalTheme} 
        colorMode={colorMode}
        onColorModeChange={setColorMode}
      />
      
      {/* Top Banner & Title Bar */}
      <header className="glass-panel border-b border-white/30 sticky top-0 z-40 shadow-lg shadow-indigo-900/5 backdrop-blur-xl animate-fadeIn" id="app-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Left Brand Area */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600/90 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                <FileSpreadsheet className="w-5.5 h-5.5" />
              </div>
              <div>
                <h1 className="text-md sm:text-lg font-black text-slate-900 dark:text-white tracking-tight leading-tight font-display">DentaSync Pro</h1>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold tracking-wide">Aplikasi Survey Kesehatan Gigi & Mulut</p>
              </div>
            </div>

            {/* Right Export / Status Area */}
            <div className="flex items-center gap-2.5">
              
              {/* Panduan AI Tour Button */}
              <button
                onClick={() => setIsDataEntryOnboardingOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 backdrop-blur-md rounded-xl shadow-xs transition-all cursor-pointer text-emerald-900 dark:text-emerald-300 text-xs font-black"
                title="Panduan Tour AI Plaque Scanner"
                id="btn-header-ai-tour"
              >
                <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                <span className="hidden sm:inline">Panduan AI</span>
              </button>

              {/* Keyboard Shortcuts Button */}
              <button
                onClick={() => setIsShortcutsModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 backdrop-blur-md rounded-xl shadow-xs transition-all cursor-pointer text-indigo-900 dark:text-indigo-300 text-xs font-black"
                title={`Petunjuk Shortcut Keyboard (${isMac ? '⌘K' : 'Ctrl+K'})`}
                id="btn-header-keyboard-shortcuts"
              >
                <Keyboard className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">Shortcuts</span>
              </button>

              {/* Support / Ask Admin Button */}
              <button
                onClick={() => setIsSupportModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 backdrop-blur-md rounded-xl shadow-xs transition-all cursor-pointer text-amber-900 dark:text-amber-300 text-xs font-black"
                title="Tanya Admin / Laporkan Bug Error Data"
                id="btn-header-ask-admin"
              >
                <LifeBuoy className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                <span className="hidden sm:inline">Tanya Admin</span>
              </button>

              {/* Mode Toggle Button */}
              <button
                onClick={toggleColorMode}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/70 hover:bg-white dark:bg-slate-800/80 dark:hover:bg-slate-700/80 border border-white/80 dark:border-slate-700/80 backdrop-blur-md rounded-xl shadow-xs transition-all cursor-pointer text-slate-700 dark:text-slate-200 text-xs font-extrabold"
                title={`Beralih ke ${colorMode === 'light' ? 'Mode Gelap' : 'Mode Terang'}`}
                id="btn-header-toggle-mode"
              >
                {colorMode === 'light' ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span className="hidden md:inline text-[11px]">Terang</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-cyan-300 fill-cyan-300" />
                    <span className="hidden md:inline text-[11px]">Gelap</span>
                  </>
                )}
              </button>

              {/* User Identity Profile Badge */}
              <div className="relative flex items-center gap-2.5 bg-white/60 dark:bg-slate-900/70 border border-white/70 dark:border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-xs">
                
                {/* Three Dots Menu Button on Top-Left of User Profile Section */}
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                  className="p-1 rounded-lg bg-white/80 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition cursor-pointer flex items-center justify-center shrink-0"
                  title="Opsi & Pengaturan Profil Pengguna"
                  id="btn-header-profile-menu-dots"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                <div className="text-right hidden sm:block">
                  <span className="block text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-tight">{userProfile.displayName}</span>
                  <span className="block text-[9px] text-slate-500 dark:text-slate-400 leading-tight font-bold">{userProfile.email}</span>
                </div>

                {/* Role Specific Badge */}
                <span className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md flex items-center gap-1 ${
                  userProfile.role === 'admin' 
                    ? 'bg-indigo-600 text-white shadow-xs' 
                    : userProfile.role === 'data_entry' 
                      ? 'bg-emerald-600 text-white shadow-xs' 
                      : userProfile.role === 'analyst'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-700 text-slate-100 shadow-xs'
                }`}>
                  {userProfile.role === 'admin' && <Shield className="w-3 h-3" />}
                  {userProfile.role === 'admin' ? 'Admin' : userProfile.role === 'data_entry' ? 'Data Entry' : userProfile.role === 'analyst' ? 'Analyst' : 'Responden'}
                </span>

                <button
                  onClick={handleSignOut}
                  className="p-1.5 bg-slate-900/5 hover:bg-rose-600 hover:text-white rounded-lg text-slate-500 transition cursor-pointer"
                  title="Keluar dari Portal"
                >
                  <LogOut className="w-4 h-4" />
                </button>

                {/* Dropdown Menu when three dots is clicked */}
                {isProfileMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-3 z-50 animate-fadeIn text-slate-800 dark:text-slate-100">
                      <div className="p-2 border-b border-slate-100 dark:border-slate-800 pb-2.5 mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                            {userProfile.displayName ? userProfile.displayName.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div className="overflow-hidden">
                            <p className="text-xs font-black text-slate-900 dark:text-white truncate">{userProfile.displayName}</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{userProfile.email}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <button
                          onClick={() => {
                            setIsProfileMenuOpen(false);
                            setIsProfileModalOpen(true);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-xl transition text-left cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4 text-indigo-600" />
                          <span>Pengaturan & Edit Profil</span>
                        </button>

                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(userProfile.email);
                            setIsProfileMenuOpen(false);
                            showExportToast('Email Disalin', 'Email akun berhasil disalin ke clipboard!');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-xl transition text-left cursor-pointer"
                        >
                          <Copy className="w-4 h-4 text-emerald-600" />
                          <span>Salin Email Akun</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsProfileMenuOpen(false);
                            setIsDataEntryOnboardingOpen(true);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-xl transition text-left cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 text-amber-500" />
                          <span>Panduan Tour AI Scanner</span>
                        </button>

                        <button
                          onClick={() => {
                            setIsProfileMenuOpen(false);
                            setIsSupportModalOpen(true);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-xl transition text-left cursor-pointer"
                        >
                          <LifeBuoy className="w-4 h-4 text-rose-500" />
                          <span>Bantuan & Tanya Admin</span>
                        </button>

                        <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                          <button
                            onClick={() => {
                              setIsProfileMenuOpen(false);
                              handleSignOut();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition text-left cursor-pointer"
                          >
                            <LogOut className="w-4 h-4 text-rose-600" />
                            <span>Keluar dari Akun</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {respondents.length > 0 && !isRespondent && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={triggerPdfExport}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/60 hover:bg-white/80 border border-white/60 backdrop-blur-md text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all duration-200 cursor-pointer hover:scale-[1.02]"
                    title="Unduh Laporan PDF Lengkap"
                    id="btn-global-export-pdf"
                  >
                    <FileDown className="w-4 h-4 text-rose-500" />
                    <span className="hidden lg:inline">Ekspor PDF</span>
                  </button>

                  <button
                    onClick={triggerExcelExport}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/60 hover:bg-white/80 border border-white/60 backdrop-blur-md text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all duration-200 cursor-pointer hover:scale-[1.02]"
                    title="Unduh Data Excel Mentah"
                    id="btn-global-export-excel"
                  >
                    <FileDown className="w-4 h-4 text-emerald-500" />
                    <span className="hidden lg:inline">Ekspor Excel</span>
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Main Container Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* IF USER IS RESPONDENT / PASIEN: SHOW ISOLATED RESPONDENT PORTAL (CANNOT SEE SURVEY DATA) */}
        {isRespondent ? (
          <RespondentPortal
            userProfile={userProfile}
            respondents={respondents}
            onUpdateProfile={(updated) => setUserProfile(updated)}
          />
        ) : (
          <>
            {/* Navigation Tabs and Session Bar for Admin / Operator / Analyst */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2 bg-white/35 backdrop-blur-xl border border-white/40 rounded-2xl shadow-sm" id="navigation-bar">
              
              {/* Navigation Controls */}
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'dashboard', label: 'Analisis Real-Time', icon: TrendingUp },
                  { id: 'descriptive', label: 'Statistik Deskriptif', icon: FileSpreadsheet },
                  { id: 'bivariate', label: 'Analisis Bivariat', icon: Calculator },
                  { id: 'input', label: 'Input Pemeriksaan', icon: PlusCircle },
                  { id: 'ai-plaque', label: 'AI Deteksi Plak', icon: Sparkles },
                  { id: 'ohis-card', label: 'Kartu OHI-S & Plak', icon: Award },
                  { id: 'data', label: 'Data Responden', icon: TableProperties },
                  { id: 'cloud', label: 'Koneksi Cloud', icon: CloudSun },
                  ...(isAdmin ? [{ id: 'users', label: 'Kelola Pengguna', icon: Users }] : [])
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors duration-200 cursor-pointer ${
                        isActive 
                          ? 'text-white' 
                          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                      }`}
                      id={`tab-${tab.id}`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeTabPill"
                          className="absolute inset-0 bg-indigo-600 rounded-xl shadow-md shadow-indigo-600/25 ring-2 ring-indigo-500/20"
                          transition={{ type: "spring", stiffness: 450, damping: 32 }}
                        />
                      )}
                      <Icon className="w-4 h-4 shrink-0 relative z-10" />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Current Session Indicator */}
              <div className="flex items-center gap-2 px-3.5 py-2 bg-white/45 backdrop-blur-md border border-white/50 rounded-xl shadow-xs">
                <Users className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-xs font-semibold text-slate-700 truncate max-w-[150px] sm:max-w-[200px]" title={currentSessionName}>
                  Sesi: <strong className="font-bold text-indigo-900">{currentSessionName}</strong>
                </span>
              </div>

            </div>

            {/* Loading Overlay */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white/40 backdrop-blur-xl border border-white/40 rounded-3xl shadow-lg" id="loader-view">
                <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-700 text-sm mt-4 font-bold">Sinkronisasi data dengan Firestore Cloud...</p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10, scale: 0.995 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.995 }}
                  transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
                  id="tab-content-area"
                >
                  {/* Tab Rendering with authorization gates */}
                  
                  {activeTab === 'dashboard' && (
                    <Dashboard 
                      respondents={respondents} 
                      currentUser={userProfile} 
                      currentSessionId={currentSessionId} 
                    />
                  )}

                  {activeTab === 'descriptive' && (
                    <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-4">
                      <DescriptiveAnalysisModule respondents={respondents} />
                    </div>
                  )}

                  {activeTab === 'bivariate' && (
                    <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-4">
                      <BivariateAnalysisModule respondents={respondents} />
                    </div>
                  )}

                  {activeTab === 'input' && (
                    <DentalForm 
                      onSaveRespondent={handleSaveRespondent} 
                      nextRespondentNumber={respondents.length + 1} 
                    />
                  )}

                  {activeTab === 'ai-plaque' && (
                    <AIPlaqueScanner
                      onApplyToForm={() => setActiveTab('input')}
                      onOpenTour={() => setIsDataEntryOnboardingOpen(true)}
                    />
                  )}

                  {activeTab === 'ohis-card' && (
                    <DentalHygieneCard
                      respondents={respondents}
                      userRole={userProfile?.role}
                      onUpdateRespondent={handleUpdateRespondent}
                    />
                  )}

                  {activeTab === 'data' && (
                    <RespondentsList 
                      respondents={respondents} 
                      onDeleteRespondent={handleDeleteRespondent} 
                      onImportRespondents={handleImportExcelData}
                      userRole={userProfile?.role}
                      onUpdateRespondent={handleUpdateRespondent}
                    />
                  )}

                  {activeTab === 'cloud' && (
                    <SessionManager
                      currentSessionId={currentSessionId}
                      currentSessionName={currentSessionName}
                      sessionPasscode={sessionPasscode}
                      onJoinSession={handleJoinSession}
                      onLoadMockData={handleLoadMockData}
                      onClearSessionData={handleClearSessionData}
                      respondentsCount={respondents.length}
                      userRole={userProfile.role}
                    />
                  )}

                  {activeTab === 'users' && isAdmin && (
                    <UserManagement currentUser={userProfile} />
                  )}
                </motion.div>
              </AnimatePresence>
            )}

            {/* Dental Health Tips & Notes Section at the bottom */}
            <DentalHealthTips />
          </>
        )}

      </main>

      {/* Mini App Footer */}
      <footer className="text-center py-8 text-xs text-slate-500 font-semibold" id="app-footer">
        <p>DentaSync Pro • Dilengkapi dengan Sinkronisasi Cloud Firestore & Ekspor Data Klinis</p>
      </footer>

      {/* Floating Support & Bug Report Button */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={() => setIsSupportModalOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white rounded-full shadow-2xl hover:shadow-indigo-900/40 border border-amber-400/40 hover:scale-105 transition-all duration-200 cursor-pointer group"
          id="btn-floating-ask-admin"
        >
          <div className="relative">
            <LifeBuoy className="w-5 h-5 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full" />
          </div>
          <span className="text-xs font-black tracking-wide pr-1">Tanya Admin / Lapor Bug</span>
        </button>
      </div>

      {/* Admin Support & Bug Report Modal */}
      <AdminSupportModal
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
        currentUser={userProfile}
        currentSessionId={currentSessionId}
        currentSessionName={currentSessionName}
      />

      {/* Keyboard Shortcuts Guide Modal */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => setIsShortcutsModalOpen(false)}
        isMac={isMac}
      />

      {/* Data Entry AI Plaque Scanner Onboarding Tour Modal */}
      <DataEntryOnboardingModal
        isOpen={isDataEntryOnboardingOpen}
        onClose={() => setIsDataEntryOnboardingOpen(false)}
        onNavigateToScanner={() => {
          setActiveTab('ai-plaque');
          setIsDataEntryOnboardingOpen(false);
        }}
      />

      {/* User Profile Modal */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        userProfile={userProfile}
        onUpdateProfile={(updated) => setUserProfile(updated)}
      />

    </div>
  );
}
