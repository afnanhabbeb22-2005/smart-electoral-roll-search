import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Upload,
  User,
  FileSpreadsheet,
  FileText,
  Printer,
  Heart,
  History,
  LayoutDashboard,
  Trash,
  Edit,
  Plus,
  Database,
  Lock,
  Settings,
  AlertTriangle,
  Sun,
  Moon,
  Mic,
  Volume2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Check,
  X,
  FileDown,
  Info,
  Users,
  Home,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Sparkles,
  Brain,
  Send,
  MessageSquare
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

// @ts-ignore
import electoralHero from './assets/images/electoral_hero_1782747168700.jpg';

// Define the Elector structure matching our DB
interface Elector {
  id: number;
  serial_number: number;
  house_number: string;
  elector_name_kn: string;
  elector_name_en: string;
  father_husband_name_kn: string;
  father_husband_name_en: string;
  gender: string;
  age: number;
  epic_number: string;
  village: string;
  booth_number: number;
  polling_station: string;
  part_number: number;
}

interface AuditLog {
  id: number;
  action: string;
  details: string;
  user_role: string;
  timestamp: string;
}

interface SearchQueryHistory {
  id: number;
  query: string;
  timestamp: string;
  results_count: number;
}

interface DashboardStats {
  totalElectors: number;
  male: number;
  female: number;
  totalBooths: number;
  totalVillages: number;
  totalParts: number;
  todaySearches: number;
  villageStats: Array<{ village: string; count: number }>;
  ageStats: Array<{ ageGroup: string; count: number }>;
  recentActions: AuditLog[];
}

export default function App() {
  // Theme & Views state
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'landing' | 'login' | 'app'>('landing');
  const [activeTab, setActiveTab] = useState<'search' | 'dashboard' | 'admin' | 'favorites' | 'history'>('search');
  
  // Auth state
  const [user, setUser] = useState<{ name: string; role: string; username: string } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [loginUsername, setLoginUsername] = useState<string>('admin');
  const [loginPassword, setLoginPassword] = useState<string>('admin123');
  const [loginError, setLoginError] = useState<string>('');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [selectedVillage, setSelectedVillage] = useState<string>('');
  const [selectedBooth, setSelectedBooth] = useState<string>('');
  const [selectedPart, setSelectedPart] = useState<string>('');
  const [selectedGender, setSelectedGender] = useState<string>('');
  const [ageMin, setAgeMin] = useState<string>('18');
  const [ageMax, setAgeMax] = useState<string>('100');
  const [houseNumberFilter, setHouseNumberFilter] = useState<string>('');
  const [epicNumberFilter, setEpicNumberFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('serial_number');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Pagination state
  const [electors, setElectors] = useState<Elector[]>([]);
  const [totalElectorsCount, setTotalElectorsCount] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Favorites state
  const [favorites, setFavorites] = useState<Elector[]>([]);

  // History state
  const [searchHistory, setSearchHistory] = useState<SearchQueryHistory[]>([]);

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Dashboard state
  const [stats, setStats] = useState<DashboardStats>({
    totalElectors: 0,
    male: 0,
    female: 0,
    totalBooths: 0,
    totalVillages: 0,
    totalParts: 0,
    todaySearches: 0,
    villageStats: [],
    ageStats: [],
    recentActions: []
  });

  // Slip Printing & Preview State
  const [activeSlip, setActiveSlip] = useState<Elector | null>(null);

  // Voice Search State
  const [isListening, setIsListening] = useState<boolean>(false);

  // Agentic AI Assistant state
  const [isAgentOpen, setIsAgentOpen] = useState<boolean>(false);
  const [agentMessages, setAgentMessages] = useState<Array<{
    id: string;
    sender: 'user' | 'agent';
    text: string;
    timestamp: Date;
    actionTriggered?: string;
  }>>([
    {
      id: 'welcome',
      sender: 'agent',
      text: "Namaste! I am your agentic election assistant. You can speak to me or type! Tell me to: \"Search for Ramesh\", \"Show dashboard stats\", \"Log in as admin\", \"Print slip for ID 5\", \"Toggle dark mode\", or ask anything about this system. I will automatically complete all the steps for you!",
      timestamp: new Date()
    }
  ]);
  const [agentInput, setAgentInput] = useState<string>('');
  const [agentStatus, setAgentStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);

  // Admin Record Modals State
  const [showAddEditModal, setShowAddEditModal] = useState<boolean>(false);
  const [editingRecord, setEditingRecord] = useState<Elector | null>(null);
  const [recordForm, setRecordForm] = useState<Partial<Elector>>({
    serial_number: 1,
    house_number: '',
    elector_name_kn: '',
    elector_name_en: '',
    father_husband_name_kn: '',
    father_husband_name_en: '',
    gender: 'Male',
    age: 30,
    epic_number: '',
    village: 'Hunsur Town',
    booth_number: 14,
    polling_station: 'Government School, Hunsur',
    part_number: 4
  });

  // OCR Upload State
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadMessage, setUploadMessage] = useState<{ text: string; type: 'success' | 'error' | '' }>({ text: '', type: '' });
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  // AI Duplicates State
  const [duplicateMatches, setDuplicateMatches] = useState<any[]>([]);
  const [isDetectingDuplicates, setIsDetectingDuplicates] = useState<boolean>(false);

  // Fetch metrics & dashboard info
  const fetchDashboardStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats');
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error('Error fetching statistics', e);
    }
  };

  // Fetch Favorites
  const fetchFavorites = async () => {
    try {
      const res = await fetch('/api/favorites');
      const data = await res.json();
      setFavorites(data);
    } catch (e) {
      console.error('Error loading favorites', e);
    }
  };

  // Fetch Audit Logs
  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/audit-logs');
      const data = await res.json();
      setAuditLogs(data);
    } catch (e) {
      console.error('Error loading audit logs', e);
    }
  };

  // Fetch Search History
  const fetchSearchHistory = async () => {
    try {
      const res = await fetch('/api/search-history');
      const data = await res.json();
      setSearchHistory(data);
    } catch (e) {
      console.error('Error loading search history', e);
    }
  };

  // Main search API caller
  const triggerSearch = async (page: number = 1) => {
    setIsLoading(true);
    try {
      const offset = (page - 1) * pageSize;
      const queryParams = new URLSearchParams({
        query: searchQuery,
        village: selectedVillage,
        booth: selectedBooth,
        part: selectedPart,
        gender: selectedGender,
        age_min: ageMin,
        age_max: ageMax,
        house_number: houseNumberFilter,
        epic_number: epicNumberFilter,
        limit: String(pageSize),
        offset: String(offset),
        sort_by: sortBy,
        sort_order: sortOrder
      });

      const res = await fetch(`/api/electors?${queryParams.toString()}`);
      const result = await res.json();

      setElectors(result.data);
      setTotalElectorsCount(result.total);
      setCurrentPage(page);
    } catch (e) {
      console.error('Search failed', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Suggestions Fetcher
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (searchQuery.trim().length < 2) {
        setSuggestions([]);
        return;
      }
      try {
        const res = await fetch(`/api/electors/suggestions?query=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        setSuggestions(data);
      } catch (e) {
        console.error(e);
      }
    };

    const timer = setTimeout(fetchSuggestions, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Initial load
  useEffect(() => {
    triggerSearch(1);
    fetchDashboardStats();
    fetchFavorites();
    fetchAuditLogs();
    fetchSearchHistory();
  }, [selectedVillage, selectedBooth, selectedPart, selectedGender, sortBy, sortOrder, pageSize]);

  // Handle Voice Search with Web Speech API
  const handleVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support Speech Recognition. Please try using Chrome or Edge.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'kn-IN'; // Default to Kannada or 'en-IN'
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onerror = (e: any) => {
      console.error(e);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const speechToText = event.results[0][0].transcript;
      setSearchQuery(speechToText);
      // Automatically trigger search
      triggerSearch(1);
    };

    recognition.start();
  };

  // --- Agentic AI Assistant Functions ---

  // Helper to read agent responses out loud
  const speakText = (text: string) => {
    if (!ttsEnabled) return;
    try {
      // Cancel any ongoing speech first
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      // Try to find a nice Indian English or local accent if available, otherwise use default
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(v => v.lang.includes('IN') || v.lang.includes('en'));
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.onstart = () => setAgentStatus('speaking');
      utterance.onend = () => setAgentStatus('idle');
      utterance.onerror = () => setAgentStatus('idle');
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error('Speech synthesis error:', e);
      setAgentStatus('idle');
    }
  };

  // Perform search with manual parameters to bypass React state async lag
  const executeSearchWithParams = async (
    query: string,
    gender: string = '',
    village: string = '',
    ageMinVal: string = '18',
    ageMaxVal: string = '100',
    epicFilter: string = ''
  ) => {
    setSearchQuery(query);
    setSelectedGender(gender);
    setSelectedVillage(village);
    setAgeMin(ageMinVal);
    setAgeMax(ageMaxVal);
    setEpicNumberFilter(epicFilter);

    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams({
        query: query,
        village: village,
        booth: selectedBooth,
        part: selectedPart,
        gender: gender,
        age_min: ageMinVal,
        age_max: ageMaxVal,
        house_number: houseNumberFilter,
        epic_number: epicFilter,
        limit: String(pageSize),
        offset: '0',
        sort_by: sortBy,
        sort_order: sortOrder
      });

      const res = await fetch(`/api/electors?${queryParams.toString()}`);
      const result = await res.json();

      setElectors(result.data);
      setTotalElectorsCount(result.total);
      setCurrentPage(1);
    } catch (e) {
      console.error('Search failed', e);
    } finally {
      setIsLoading(false);
    }
  };

  // Process structured agent actions in frontend
  const executeAgentAction = async (action: string, params: any) => {
    switch (action) {
      case 'SET_VIEW_MODE':
        if (params?.view) {
          setViewMode(params.view);
        }
        break;

      case 'SET_TAB':
        if (params?.tab) {
          setViewMode('app');
          // If tab is admin, but user is not logged in, simulate admin login for convenience
          if (params.tab === 'admin' && !user) {
            setUser({ name: "Officer Command", role: "Admin", username: "admin" });
          }
          setActiveTab(params.tab);
        }
        break;

      case 'SEARCH':
        setViewMode('app');
        setActiveTab('search');
        await executeSearchWithParams(
          params?.query || '',
          params?.gender || '',
          params?.village || '',
          params?.age_min ? String(params.age_min) : '18',
          params?.age_max ? String(params.age_max) : '100',
          params?.epic_number || ''
        );
        break;

      case 'TOGGLE_DARK_MODE':
        setDarkMode(prev => !prev);
        break;

      case 'LOGIN_AS_ADMIN':
        setUser({ name: "Officer Command", role: "Admin", username: "admin" });
        setViewMode('app');
        setActiveTab('admin');
        break;

      case 'VIEW_VOTER_DETAILS':
      case 'PRINT_VOTER_SLIP':
        setViewMode('app');
        setActiveTab('search');
        // Retrieve elector by epicNumber, id, or text query
        const lookupQuery = params?.epicNumber || params?.id || params?.query || '';
        if (lookupQuery) {
          try {
            const queryParams = new URLSearchParams({
              query: String(lookupQuery),
              limit: '1',
              offset: '0'
            });
            const res = await fetch(`/api/electors?${queryParams.toString()}`);
            const result = await res.json();
            if (result.data && result.data.length > 0) {
              const matched = result.data[0];
              setActiveSlip(matched); // Displays printable preview modal
            }
          } catch (err) {
            console.error('Agent lookup voter error:', err);
          }
        }
        break;

      case 'ADD_VOTER':
        setViewMode('app');
        setActiveTab('search');
        // Ensure user is logged in to perform add actions
        if (!user) {
          setUser({ name: "Officer Command", role: "Admin", username: "admin" });
        }
        setRecordForm({
          serial_number: electors.length > 0 ? Math.max(...electors.map(e => e.serial_number || 0)) + 1 : 1,
          house_number: params?.house_number || '',
          elector_name_en: params?.name || '',
          elector_name_kn: '',
          father_husband_name_kn: '',
          father_husband_name_en: '',
          gender: params?.gender || 'Male',
          age: params?.age || 30,
          epic_number: params?.epic_number || `KA/02/GEN-${Math.floor(Math.random() * 1000000)}`,
          village: params?.village || 'Hunsur Town',
          booth_number: 14,
          polling_station: 'Government School, Hunsur',
          part_number: 4
        });
        setEditingRecord(null);
        setShowAddEditModal(true);
        break;

      case 'GENERAL_TALK':
      default:
        // No client mutation, just vocal response handled in caller
        break;
    }
  };

  const sendAgentCommand = async (commandText: string) => {
    if (!commandText.trim()) return;

    // Add user message
    const userMsgId = 'user-' + Date.now();
    const newUserMsg = {
      id: userMsgId,
      sender: 'user' as const,
      text: commandText,
      timestamp: new Date()
    };
    setAgentMessages(prev => [...prev, newUserMsg]);
    setAgentInput('');
    setAgentStatus('processing');

    try {
      const currentState = {
        viewMode,
        activeTab,
        isAdmin: !!user,
        darkMode,
        searchQuery,
        totalElectorsLoaded: electors.length
      };

      const res = await fetch('/api/agent/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: commandText, state: currentState })
      });
      const data = await res.json();

      if (data.success && data.result) {
        const { action, params, reply } = data.result;

        // Add agent response
        const agentMsgId = 'agent-' + Date.now();
        setAgentMessages(prev => [...prev, {
          id: agentMsgId,
          sender: 'agent',
          text: reply,
          timestamp: new Date(),
          actionTriggered: action !== 'GENERAL_TALK' ? `${action} action performed` : undefined
        }]);

        // Speak response first
        speakText(reply);

        // Execute frontend action
        await executeAgentAction(action, params);
      } else {
        throw new Error('Unsuccessful API call');
      }
    } catch (err) {
      console.error('Agent processing failed:', err);
      const errorReply = "I was unable to complete that command because of an error. Please try again.";
      setAgentMessages(prev => [...prev, {
        id: 'agent-err-' + Date.now(),
        sender: 'agent',
        text: errorReply,
        timestamp: new Date()
      }]);
      speakText(errorReply);
    }
  };

  // State to switch recognition language
  const [agentMicLang, setAgentMicLang] = useState<'en-IN' | 'kn-IN'>('en-IN');

  const handleAgentMicToggle = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support Speech Recognition. Please try using Chrome or Edge.");
      return;
    }

    if (agentStatus === 'listening') {
      setAgentStatus('idle');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = agentMicLang;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setAgentStatus('listening');
    };

    recognition.onerror = (e: any) => {
      console.error('Mic Agent error:', e);
      setAgentStatus('idle');
    };

    recognition.onend = () => {
      setAgentStatus('idle');
    };

    recognition.onresult = (event: any) => {
      const speechToText = event.results[0][0].transcript;
      sendAgentCommand(speechToText);
    };

    recognition.start();
  };

  // Login handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setShowLoginModal(false);
        setViewMode('app');
        fetchDashboardStats(); // refresh actions log
      } else {
        setLoginError(data.message || 'Incorrect credentials');
      }
    } catch (err) {
      setLoginError('Server connection issue.');
    }
  };

  // Logout handler
  const handleLogout = () => {
    setUser(null);
    setActiveTab('search');
    setViewMode('landing');
  };

  // Add or Edit Elector submission
  const handleSaveElector = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingRecord ? `/api/admin/electors/${editingRecord.id}` : '/api/admin/electors';
      const method = editingRecord ? 'PUT' : 'POST';

      const payload = {
        ...recordForm,
        epic_number: recordForm.epic_number || `KA/02/015/${Math.floor(100000 + Math.random() * 900000)}`,
        booth_number: recordForm.booth_number || 1,
        part_number: recordForm.part_number || 1,
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'Admin'
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        setShowAddEditModal(false);
        triggerSearch(currentPage);
        fetchDashboardStats();
        alert(editingRecord ? 'Record updated successfully!' : 'Record added successfully!');
      } else {
        alert(data.message || 'Failed to save record.');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating record database.');
    }
  };

  // Delete Elector Record
  const handleDeleteElector = async (id: number) => {
    if (!confirm('Are you absolutely sure you want to delete this voter record from the 2002 electoral roll? This action cannot be undone.')) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/electors/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': user?.role || 'Admin'
        }
      });
      const data = await res.json();
      if (data.success) {
        triggerSearch(currentPage);
        fetchDashboardStats();
        alert('Voter record deleted successfully.');
      } else {
        alert('Deletion failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Favorites
  const toggleFavorite = async (elector: Elector) => {
    try {
      const res = await fetch(`/api/favorites/${elector.id}`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        fetchFavorites();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // File Upload Handlers (Drag and Drop / Button Click)
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setUploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const handleFileUploadSubmit = async () => {
    if (!uploadFile) {
      alert("Please select a scanned PDF or roll image to upload.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(15);
    setUploadMessage({ text: '', type: '' });

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('role', user?.role || 'Admin');
    formData.append('userName', user?.name || 'Administrator');

    // Simulate upload progression for visual polish
    const interval = setInterval(() => {
      setUploadProgress((old) => {
        if (old >= 85) {
          clearInterval(interval);
          return 85;
        }
        return old + 10;
      });
    }, 400);

    try {
      const res = await fetch('/api/admin/upload-file', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      clearInterval(interval);
      setUploadProgress(100);

      if (data.success) {
        setUploadMessage({
          text: `Success! ${data.message}`,
          type: 'success'
        });
        setUploadFile(null);
        fetchDashboardStats();
        triggerSearch(1);
      } else {
        setUploadMessage({
          text: data.message || 'OCR processing failed.',
          type: 'error'
        });
      }
    } catch (err: any) {
      clearInterval(interval);
      setUploadMessage({
        text: 'Connection to AI OCR services failed. Check server status.',
        type: 'error'
      });
    } finally {
      setIsUploading(false);
    }
  };

  // AI Duplicate Voter Detection
  const handleDetectDuplicates = async () => {
    setIsDetectingDuplicates(true);
    setDuplicateMatches([]);
    try {
      const res = await fetch('/api/admin/detect-duplicates', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setDuplicateMatches(data.duplicates);
        if (data.duplicates.length === 0) {
          alert('No duplicates found in the tested voter pool. Great job!');
        }
      } else {
        alert('Failed to detect duplicates.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsDetectingDuplicates(false);
    }
  };

  // Export search results to CSV (client-side generation for speed)
  const exportToCSV = () => {
    if (electors.length === 0) {
      alert("No data available to export.");
      return;
    }
    const headers = [
      "Serial Number", "House Number", "Kannada Name", "English Transliteration",
      "Father/Husband Kannada", "Father/Husband English", "Gender", "Age",
      "Village", "Polling Station"
    ];

    const rows = electors.map(e => [
      e.serial_number,
      `"${e.house_number}"`,
      `"${e.elector_name_kn}"`,
      `"${e.elector_name_en}"`,
      `"${e.father_husband_name_kn}"`,
      `"${e.father_husband_name_en}"`,
      e.gender,
      e.age,
      `"${e.village}"`,
      `"${e.polling_station}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Hunsur_2002_Electoral_Roll_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trigger Print Slip Flow
  const handlePrintSlip = (elector: Elector) => {
    setActiveSlip(elector);
  };

  const clearFilters = () => {
    setSelectedVillage('');
    setSelectedBooth('');
    setSelectedPart('');
    setSelectedGender('');
    setAgeMin('18');
    setAgeMax('100');
    setHouseNumberFilter('');
    setEpicNumberFilter('');
    setSearchQuery('');
  };

  return (
    <div id="app-root" className={`min-h-screen transition-colors duration-300 font-sans ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'}`}>
      
      {/* Voter Slip Printable Card Section (HIDDEN in web view, visible during print) */}
      {activeSlip && (
        <div className="hidden print:block p-8 bg-white text-black border-4 border-double border-slate-800 max-w-lg mx-auto rounded-md">
          <div className="text-center border-b pb-4 mb-4">
            <h2 className="text-xl font-bold tracking-tight">SMART ELECTORAL ROLL SEARCH SYSTEM</h2>
            <p className="text-xs font-semibold text-slate-600">ಕರ್ನಾಟಕ ಸರ್ಕಾರ - GOVERNMENT OF KARNATAKA</p>
            <p className="text-sm font-bold mt-1">ಹುಣಸೂರು ವಿಧಾನಸಭಾ ಕ್ಷೇತ್ರ - 2002 / HUNSUR ASSEMBLY CONSTITUENCY - 2002</p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="border-r pr-2 space-y-2">
              <p><strong>ಕ್ರಮ ಸಂಖ್ಯೆ / Serial No:</strong> {activeSlip.serial_number}</p>
              <p><strong>ಮನೆ ಸಂಖ್ಯೆ / House No:</strong> {activeSlip.house_number}</p>
              <p><strong>ಲಿಂಗ / Gender:</strong> {activeSlip.gender === 'Male' ? 'ಪುರುಷ / Male' : 'ಮಹಿಳೆ / Female'}</p>
              <p><strong>ವಯಸ್ಸು / Age:</strong> {activeSlip.age}</p>
            </div>
            <div className="space-y-2">
              <p><strong>ಮತದಾರರ ಹೆಸರು / Name:</strong></p>
              <p className="text-base font-bold text-slate-900">{activeSlip.elector_name_kn}</p>
              <p className="text-sm font-bold text-slate-700">{activeSlip.elector_name_en}</p>
              
              <p className="mt-2"><strong>ಗಂಡ/ತಂದೆಯ ಹೆಸರು / Guardian:</strong></p>
              <p className="font-semibold">{activeSlip.father_husband_name_kn}</p>
              <p className="text-xs font-semibold text-slate-700">{activeSlip.father_husband_name_en}</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-dashed">
            <p className="text-xs"><strong>ಮತದಾನ ಕೇಂದ್ರ / Polling Station:</strong> {activeSlip.polling_station}</p>
            <p className="text-xs mt-1"><strong>ಗ್ರಾಮ / Village:</strong> {activeSlip.village}</p>
          </div>
          <div className="text-center text-[10px] text-slate-500 mt-6 pt-2 border-t">
            Generated via Smart Electoral Roll Search Portal. Secure Official Print.
          </div>
        </div>
      )}

      {/* Interactive Voter Details Modal (Visible on screen, hidden on print) */}
      {activeSlip && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 print:hidden">
          <div className={`w-full max-w-lg rounded-xl shadow-2xl overflow-hidden border transition-all ${
            darkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            {/* Modal Header */}
            <div className="px-5 py-4 border-b flex justify-between items-center bg-blue-600 text-white">
              <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center space-x-2">
                <Users className="h-4 w-4" />
                <span>Voter Details Card / ಮತದಾರರ ವಿವರಗಳು</span>
              </h3>
              <button
                onClick={() => setActiveSlip(null)}
                className="text-white hover:text-slate-200 text-xs font-bold bg-white/10 hover:bg-white/25 px-2.5 py-1 rounded transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Modal Content - Beautiful Elector Card representation */}
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-start border-b pb-3.5 border-dashed dark:border-slate-800">
                <div>
                  <p className="text-[10px] font-bold text-blue-500 uppercase">State / Assembly</p>
                  <p className="text-xs font-bold">Karnataka • Hunsur (2002)</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-blue-500 uppercase">Serial Number / ಕ್ರಮ ಸಂಖ್ಯೆ</p>
                  <p className="text-sm font-extrabold font-mono text-blue-600 dark:text-blue-400">#{activeSlip.serial_number}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Voter Name / ಹೆಸರು (ಕನ್ನಡ)</label>
                  <p className="text-base font-extrabold text-blue-600 dark:text-blue-400">{activeSlip.elector_name_kn}</p>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Voter Name (English)</label>
                  <p className="text-base font-bold text-slate-800 dark:text-slate-100">{activeSlip.elector_name_en}</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Father/Husband / ತಂದೆ/ಗಂಡ (ಕನ್ನಡ)</label>
                  <p className="font-semibold text-slate-700 dark:text-slate-200">{activeSlip.father_husband_name_kn}</p>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Father/Husband (English)</label>
                  <p className="font-medium text-slate-700 dark:text-slate-200">{activeSlip.father_husband_name_en}</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Gender / ಲಿಂಗ</label>
                  <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold mt-0.5 ${
                    activeSlip.gender === 'Male' ? 'bg-blue-500/10 text-blue-500' : 'bg-pink-500/10 text-pink-500'
                  }`}>
                    {activeSlip.gender === 'Male' ? 'పురుష / Male' : 'ಮಹಿಳೆ / Female'}
                  </span>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Age / ವಯಸ್ಸು</label>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activeSlip.age} Years</p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">House Number / ಮನೆ ಸಂಖ್ಯೆ</label>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activeSlip.house_number}</p>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Village / ಗ್ರಾಮ</label>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{activeSlip.village}</p>
                </div>

                <div className="col-span-2 border-t pt-3 border-dashed dark:border-slate-800">
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">Polling Station / ಮತದಾನ ಕೇಂದ್ರ</label>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{activeSlip.polling_station}</p>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="px-5 py-4 border-t flex justify-end space-x-2 bg-slate-50 dark:bg-slate-950">
              <button
                onClick={() => setActiveSlip(null)}
                className="px-4 py-2 border rounded-lg text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close Details
              </button>
              <button
                onClick={() => {
                  window.print();
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Voter Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. LANDING PAGE VIEW */}
      {viewMode === 'landing' && (
        <div className="flex flex-col min-h-screen font-sans">
          {/* Landing Header */}
          <nav className={`border-b transition-colors duration-300 ${darkMode ? 'bg-slate-900 border-slate-800/80 text-white shadow-lg/50' : 'bg-white/80 backdrop-blur-md border-slate-100 text-slate-800'} py-4 px-6 sticky top-0 z-40 shadow-sm`}>
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center space-x-3 group">
                <div className="bg-blue-600 p-2.5 rounded-xl text-white shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform duration-300">
                  <Users className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h1 className="font-extrabold text-sm md:text-base tracking-tight leading-none text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Hunsur Electoral Portal</h1>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 font-extrabold uppercase tracking-widest block mt-1">Karnataka 2002 Roll</span>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={`p-2 rounded-xl transition-all duration-300 border ${darkMode ? 'bg-slate-850 hover:bg-slate-800 border-slate-800 text-amber-400 shadow-inner' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-indigo-500'}`}
                  title="Toggle Theme"
                >
                  {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
                </button>
                {user ? (
                  <div className="flex items-center space-x-3 bg-slate-100 dark:bg-slate-900 px-3.5 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 hidden sm:inline">Hello, {user.name}</span>
                    <button
                      onClick={() => setViewMode('app')}
                      className="bg-blue-600 hover:bg-blue-500 hover:scale-[1.02] active:scale-[0.98] text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition-all shadow-md shadow-blue-500/10 cursor-pointer"
                    >
                      Go to Portal
                    </button>
                    <button
                      onClick={handleLogout}
                      className="text-xs text-slate-400 hover:text-red-500 font-extrabold cursor-pointer transition-colors"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setLoginUsername('admin');
                      setLoginPassword('admin123');
                      setViewMode('login');
                    }}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl tracking-wider uppercase transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-blue-500/15 flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Officer Login</span>
                  </button>
                )}
              </div>
            </div>
          </nav>

          {/* Hero Section */}
          <div className={`flex-grow py-12 md:py-24 px-6 relative overflow-hidden transition-colors duration-500 ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50/70 text-slate-800'}`}>
            {/* Background Image with elegant overlay */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
              <img
                src={electoralHero}
                alt="Karnataka Electoral Heritage"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-[0.12] dark:opacity-[0.18] transition-opacity duration-500 scale-[1.03]"
              />
              <div className={`absolute inset-0 ${darkMode ? 'bg-gradient-to-b from-slate-950/30 via-slate-950/80 to-slate-950' : 'bg-gradient-to-b from-slate-50/20 via-slate-50/80 to-slate-50'}`} />
            </div>

            {/* Tech grid overlay decoration */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none z-0" />
            
            {/* Ambient colorful orbs */}
            <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl pointer-events-none animate-pulse z-0" />
            <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none z-0" />

            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center space-x-2 bg-blue-500/10 text-blue-500 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-inner border border-blue-500/10">
                    <span>Constituency No. 21 - Hunsur (ಹಣಸೂರು)</span>
                  </div>
                  <div className="inline-flex items-center space-x-1.5 bg-emerald-500/10 text-emerald-500 px-3 py-1.5 rounded-xl text-xs font-extrabold border border-emerald-500/10">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span>System Active & Secure</span>
                  </div>
                </div>

                <h2 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
                  Historical Electoral <br className="hidden md:inline" />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400">Roll Search System</span>
                </h2>
                <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 max-w-xl leading-relaxed">
                  Welcome to the authorized digital portal of the 2002 Hunsur Assembly Constituency Electoral Roll. 
                  Look up registered voter files, retrieve verified location details, and instantly compile print-ready, double-bordered digital voter cards.
                </p>

                <div className="flex flex-wrap gap-4 pt-2">
                  <button
                    onClick={() => {
                      setViewMode('app');
                      setActiveTab('search');
                    }}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 hover:scale-[1.02] active:scale-[0.98] text-white font-extrabold px-6 py-4 rounded-xl text-sm transition-all duration-300 shadow-md hover:shadow-xl hover:shadow-blue-500/20 flex items-center space-x-2 cursor-pointer"
                  >
                    <Search className="h-4.5 w-4.5" />
                    <span>Search Electoral Roll / ಮತದಾರರ ಹುಡುಕಾಟ</span>
                  </button>

                  <button
                    onClick={() => {
                      setViewMode('app');
                      setActiveTab('dashboard');
                    }}
                    className={`font-extrabold px-6 py-4 rounded-xl text-sm transition-all duration-300 border flex items-center space-x-2 hover:scale-[1.02] active:scale-[0.98] cursor-pointer shadow-sm ${
                      darkMode ? 'border-slate-800 hover:bg-slate-900 hover:border-slate-700 text-white bg-slate-900' : 'border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-800 bg-white'
                    }`}
                  >
                    <LayoutDashboard className="h-4.5 w-4.5 text-blue-500" />
                    <span>View Analytics Dashboard</span>
                  </button>
                </div>

                {/* Badges/Tags */}
                <div className="flex flex-wrap gap-6 items-center pt-4 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center space-x-1.5">
                    <Check className="h-4 w-4 text-emerald-500 font-bold" />
                    <span>Fully Bilingual (ಕನ್ನಡ / EN)</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Check className="h-4 w-4 text-emerald-500 font-bold" />
                    <span>Secure Local DB Backend</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Check className="h-4 w-4 text-emerald-500 font-bold" />
                    <span>Digital Voter Card Printing</span>
                  </div>
                </div>
              </div>

              {/* Right Hero Graphic */}
              <div className="lg:col-span-5">
                <div className={`p-8 rounded-2xl border shadow-2xl relative overflow-hidden transition-all duration-300 hover:shadow-blue-500/10 ${
                  darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-100'
                }`}>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>
                  
                  {/* Digital Voter Slip Preview Card */}
                  <div className="border-4 border-double border-blue-500 p-5 rounded-2xl bg-gradient-to-br from-blue-500/5 to-indigo-500/5 text-center relative z-10 space-y-4 hover:scale-[1.01] transition-transform duration-300">
                    <div className="border-b pb-2.5 border-dashed border-blue-500/30">
                      <p className="text-[10px] font-extrabold text-blue-500 uppercase tracking-widest">ಕನ್ನಡ / ENGLISH</p>
                      <h4 className="font-extrabold text-xs dark:text-white text-slate-900 tracking-wide">VOTER DETAILS PREVIEW CARD</h4>
                      <p className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase mt-0.5">Electoral Roll Year: 2002</p>
                    </div>

                    <div className="text-left text-xs space-y-2 dark:text-slate-300 text-slate-700 font-medium">
                      <p className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1"><strong className="text-slate-400">Name / ಹೆಸರು:</strong> <span className="font-bold text-blue-600 dark:text-blue-400">ರಮೇಶ್ / RAMESH</span></p>
                      <p className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1"><strong className="text-slate-400">Guardian / ಪೋಷಕರು:</strong> <span>ಕೆ ಗೌಡ / K GOWDA</span></p>
                      <p className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-1"><strong className="text-slate-400">House No / ಮನೆ ಸಂಖ್ಯೆ:</strong> <span className="font-mono font-bold">142/A</span></p>
                      <p className="flex justify-between"><strong className="text-slate-400">Village / ಗ್ರಾಮ:</strong> <span className="font-bold">Hunsur Town</span></p>
                    </div>

                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 py-2 rounded-xl font-mono text-[10px] font-bold text-white tracking-widest shadow-md">
                      SAMPLE DIGITAL CARD
                    </div>
                  </div>

                  {/* Portal Status Metrics */}
                  <div className="mt-6 grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-center">
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-100 dark:border-slate-800">
                      <p className="text-3xl font-extrabold text-blue-600 dark:text-blue-400">10k+</p>
                      <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest mt-1">Voter Records</p>
                    </div>
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-100 dark:border-slate-800">
                      <p className="text-3xl font-extrabold text-amber-500">2002</p>
                      <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-widest mt-1">Roll Archives</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Facts Row */}
          <div className={`py-10 border-t border-b transition-colors duration-300 ${
            darkMode ? 'bg-slate-900/40 border-slate-800 text-slate-300' : 'bg-slate-100/40 border-slate-200 text-slate-600'
          }`}>
            <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Assembly Name</p>
                <p className="text-base font-extrabold text-slate-800 dark:text-slate-200">Hunsur (ಹುಣಸೂರು)</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">District Region</p>
                <p className="text-base font-extrabold text-slate-800 dark:text-slate-200">Mysuru (ಮೈಸೂರು)</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Bilingual Support</p>
                <p className="text-base font-extrabold text-slate-800 dark:text-slate-200">ಕನ್ನಡ / English</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">System Platform</p>
                <p className="text-base font-extrabold text-slate-800 dark:text-slate-200">E-Governance Standard</p>
              </div>
            </div>
          </div>

          {/* Detailed Features Section */}
          <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
            <div className="text-center space-y-3">
              <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight dark:text-white text-slate-900">Features Configured for Public & Admin Audits</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-lg mx-auto">Explore the rich functional toolsets developed for the electoral roll system.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className={`p-6 rounded-2xl border space-y-4 hover:-translate-y-1 hover:border-blue-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/5 ${
                darkMode ? 'bg-slate-900/40 border-slate-800/80' : 'bg-white border-slate-200'
              }`}>
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shadow-inner">
                  <Search className="h-5.5 w-5.5" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-extrabold text-base dark:text-white text-slate-900">Bilingual Search Engine</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Search through scanned records seamlessly. Use English or Kannada characters to locate names, guardian names, house numbers, or villages with smart indexing.
                  </p>
                </div>
              </div>

              <div className={`p-6 rounded-2xl border space-y-4 hover:-translate-y-1 hover:border-emerald-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/5 ${
                darkMode ? 'bg-slate-900/40 border-slate-800/80' : 'bg-white border-slate-200'
              }`}>
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shadow-inner">
                  <Printer className="h-5.5 w-5.5" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-extrabold text-base dark:text-white text-slate-900">Voter Card Printing</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Print official-format double-bordered voter slips with dynamic assembly numbers, Karnataka state credentials, and proper regional language transcribing.
                  </p>
                </div>
              </div>

              <div className={`p-6 rounded-2xl border space-y-4 hover:-translate-y-1 hover:border-amber-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/5 ${
                darkMode ? 'bg-slate-900/40 border-slate-800/80' : 'bg-white border-slate-200'
              }`}>
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shadow-inner">
                  <ShieldCheck className="h-5.5 w-5.5" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-extrabold text-base dark:text-white text-slate-900">Admin Security & Logs</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Authorized Officers can audit the database, append new elector entries, scan for duplicate entries with AI-powered checks, and download backups.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <footer className={`mt-auto py-8 border-t text-center text-xs text-slate-400 ${
            darkMode ? 'bg-slate-900/60 border-slate-800 bg-slate-900' : 'bg-white border-slate-100'
          }`}>
            <p className="font-medium">© 2026 Smart Electoral Roll Search Portal • Mysuru District Region, Karnataka.</p>
            <p className="mt-1 text-[10px] text-slate-500">Developed in accordance with the 2002 electoral data preservation frameworks. Unauthorized modifications strictly tracked via security audits.</p>
          </footer>
        </div>
      )}

      {/* 2. LOGIN PAGE VIEW */}
      {viewMode === 'login' && (
        <div className={`min-h-screen flex flex-col justify-between relative overflow-hidden transition-colors duration-500 ${
          darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50/70 text-slate-800'
        }`}>
          {/* Subtle blurred Background Image */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
            <img
              src={electoralHero}
              alt="Karnataka Electoral Heritage"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-[0.08] dark:opacity-[0.12] blur-sm scale-105"
            />
            <div className={`absolute inset-0 ${darkMode ? 'bg-gradient-to-b from-slate-950/10 via-slate-950/90 to-slate-950' : 'bg-gradient-to-b from-slate-50/5 via-slate-50/95 to-slate-50'}`} />
          </div>

          {/* Header */}
          <header className="px-6 py-4 flex justify-between items-center max-w-7xl mx-auto w-full border-b dark:border-slate-800 border-slate-200 relative z-10">
            <button
              onClick={() => setViewMode('landing')}
              className={`flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer hover:opacity-85 ${
                darkMode ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </button>
            
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-full transition-colors ${darkMode ? 'hover:bg-slate-800 text-amber-400' : 'hover:bg-slate-100 text-indigo-500'}`}
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </header>

          {/* Centered Form Card */}
          <div className="flex items-center justify-center px-4 py-12 flex-grow">
            <div className={`w-full max-w-md rounded-2xl p-8 shadow-2xl border relative overflow-hidden transition-all duration-300 hover:shadow-blue-500/5 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              {/* Subtle background decoration inside card */}
              <div className="absolute -top-12 -right-12 w-24 h-24 bg-blue-500/10 rounded-full blur-xl pointer-events-none"></div>

              <div className="text-center mb-8 relative z-10">
                <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-3.5 rounded-2xl w-14 h-14 mx-auto flex items-center justify-center mb-3.5 text-white shadow-lg shadow-blue-500/20">
                  <Lock className="h-6 w-6" />
                </div>
                <h3 className="font-extrabold text-xl tracking-tight dark:text-white text-slate-900">Electoral Officer Portal</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5 leading-relaxed">
                  Access administrative tools, database records, audit logs, and search system diagnostics.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-5 text-sm relative z-10">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 dark:text-slate-500 mb-1.5">Username</label>
                  <input
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    className={`w-full text-sm rounded-xl p-3 border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      darkMode ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-700' : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                    }`}
                    placeholder="Enter officer username"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 dark:text-slate-500 mb-1.5">Password</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className={`w-full text-sm rounded-xl p-3 border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      darkMode ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-700' : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                    }`}
                    placeholder="Enter secret password"
                  />
                </div>

                {loginError && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                    <p className="text-xs text-red-500 font-extrabold text-center">{loginError}</p>
                  </div>
                )}

                {/* Accounts Card with Interactive Autofill Badge Buttons */}
                <div className="bg-blue-500/5 p-4 rounded-2xl border dark:border-slate-800/80 border-slate-200/60 text-xs text-slate-400 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-extrabold text-blue-500 uppercase tracking-widest text-[9px]">Demo Officer Credentials:</p>
                    <span className="text-[9px] bg-blue-500/10 text-blue-500 px-1.5 py-0.5 rounded-md font-bold">Click to Autofill</span>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setLoginUsername('admin');
                      setLoginPassword('admin123');
                    }}
                    className="w-full flex justify-between items-center border-b pb-1.5 border-dashed border-slate-200 dark:border-slate-800 text-left hover:text-blue-500 dark:hover:text-blue-400 transition-colors group cursor-pointer"
                    title="Click to fill Admin details"
                  >
                    <span>Admin Level:</span>
                    <span className="font-mono font-extrabold bg-white dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 group-hover:border-blue-500/30">
                      admin / admin123
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLoginUsername('operator');
                      setLoginPassword('operator123');
                    }}
                    className="w-full flex justify-between items-center pt-0.5 text-left hover:text-blue-500 dark:hover:text-blue-400 transition-colors group cursor-pointer"
                    title="Click to fill Operator details"
                  >
                    <span>Operator Level:</span>
                    <span className="font-mono font-extrabold bg-white dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800 px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 group-hover:border-blue-500/30">
                      operator / operator123
                    </span>
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold py-3.5 rounded-xl text-xs tracking-wider uppercase transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-blue-500/15 cursor-pointer flex items-center justify-center space-x-2"
                >
                  <ShieldCheck className="h-4.5 w-4.5" />
                  <span>Verify and Sign In</span>
                </button>
              </form>

              <div className="text-center mt-6">
                <button
                  onClick={() => setViewMode('landing')}
                  className="text-xs text-slate-400 hover:text-blue-500 font-semibold cursor-pointer"
                >
                  Go Back to Homepage
                </button>
              </div>

            </div>
          </div>

          {/* Footer */}
          <footer className="py-6 text-center text-[10px] text-slate-400">
            Authorized administrative system access. All logins, modifications, and activities are logged in the secure SQLite database.
          </footer>
        </div>
      )}

      {/* 3. MAIN APP VIEW */}
      {viewMode === 'app' && (
        <>
          {/* Top Banner & Header */}
          <header id="header-container" className="bg-slate-900 text-white print:hidden border-b-4 border-blue-600 shadow-md relative overflow-hidden">
            {/* Background Image decoration */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none z-0">
              <img
                src={electoralHero}
                alt="Header BG"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-[0.14] scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/90 to-slate-950/80" />
            </div>

            <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2.5 rounded-lg text-white shadow-inner flex items-center justify-center">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-widest bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded">
                  OFFICIAL PORTAL
                </span>
                <span className="text-xs font-medium text-slate-400">
                  MYSURU DISTRICT • HUNSUR 2002
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight">
                Smart Electoral Roll Search System
              </h1>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-3">
            {/* Dark Mode toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-full hover:bg-slate-800 transition-colors bg-slate-800/60"
              title="Toggle Theme"
            >
              {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-indigo-200" />}
            </button>

            {/* Language/Local Time Badge */}
            <div className="text-xs bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 font-medium">
              <span className="text-slate-400">Time:</span> 10:30 AM (IST)
            </div>

            {/* Auth / Profile Area */}
            {user ? (
              <div className="flex items-center space-x-2 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <div className="h-6 w-6 rounded-full bg-blue-500 flex items-center justify-center text-xs font-bold text-white">
                  {user.name[0]}
                </div>
                <div className="text-left text-xs">
                  <p className="font-bold leading-none">{user.name}</p>
                  <p className="text-[10px] text-slate-400 leading-none mt-1">{user.role}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-slate-400 hover:text-red-400 text-xs font-semibold pl-2 border-l border-slate-700 transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setLoginUsername('admin');
                  setLoginPassword('admin123');
                  setViewMode('login');
                }}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2 rounded-lg text-xs tracking-wider uppercase transition-all shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Officer Login</span>
              </button>
            )}
          </div>
        </div>

        {/* Global Navigation Strip */}
        <div className="bg-slate-800 border-t border-slate-700/60">
          <div className="max-w-7xl mx-auto px-4 flex space-x-1 md:space-x-2 overflow-x-auto">
            <button
              onClick={() => setViewMode('landing')}
              className="py-3 px-4 font-bold text-xs tracking-wider uppercase border-b-2 border-transparent text-slate-300 hover:text-white hover:bg-slate-900/10 transition-all shrink-0 flex items-center space-x-1.5"
            >
              <Home className="h-4 w-4 text-blue-500" />
              <span>Portal Home</span>
            </button>

            <button
              onClick={() => setActiveTab('search')}
              className={`py-3 px-4 font-bold text-xs tracking-wider uppercase border-b-2 transition-all shrink-0 flex items-center space-x-1.5 ${
                activeTab === 'search'
                  ? 'border-blue-500 text-blue-400 bg-slate-900/40'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              <Search className="h-4 w-4" />
              <span>Elector Search</span>
            </button>

            <button
              onClick={() => setActiveTab('dashboard')}
              className={`py-3 px-4 font-bold text-xs tracking-wider uppercase border-b-2 transition-all shrink-0 flex items-center space-x-1.5 ${
                activeTab === 'dashboard'
                  ? 'border-blue-500 text-blue-400 bg-slate-900/40'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Analytics Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('favorites')}
              className={`py-3 px-4 font-bold text-xs tracking-wider uppercase border-b-2 transition-all shrink-0 flex items-center space-x-1.5 ${
                activeTab === 'favorites'
                  ? 'border-blue-500 text-blue-400 bg-slate-900/40'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              <Heart className="h-4 w-4" />
              <span>Favorites ({favorites.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('history')}
              className={`py-3 px-4 font-bold text-xs tracking-wider uppercase border-b-2 transition-all shrink-0 flex items-center space-x-1.5 ${
                activeTab === 'history'
                  ? 'border-blue-500 text-blue-400 bg-slate-900/40'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              <History className="h-4 w-4" />
              <span>Search Logs</span>
            </button>

            {user && (user.role === 'Admin' || user.role === 'Data Entry Operator') && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`py-3 px-4 font-bold text-xs tracking-wider uppercase border-b-2 transition-all shrink-0 flex items-center space-x-1.5 ${
                  activeTab === 'admin'
                    ? 'border-blue-500 text-blue-400 bg-slate-900/40'
                    : 'border-transparent text-amber-400 hover:text-amber-300 hover:bg-slate-900/10'
                }`}
              >
                <Settings className="h-4 w-4" />
                <span>Admin Roll Hub</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 py-6 print:hidden">

        {/* 1. ELECTOR SEARCH TAB */}
        {activeTab === 'search' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            
            {/* Filter Sidebar */}
            <div className={`lg:col-span-1 rounded-xl p-5 shadow-sm border transition-colors ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-blue-500" />
                  <span>Search Filters</span>
                </h3>
                <button
                  onClick={clearFilters}
                  className="text-xs font-semibold text-red-500 hover:text-red-600 transition-colors cursor-pointer"
                >
                  Reset All
                </button>
              </div>

              <div className="space-y-4">
                {/* Village Filter */}
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Village (ಗ್ರಾಮ)</label>
                  <select
                    value={selectedVillage}
                    onChange={(e) => setSelectedVillage(e.target.value)}
                    className={`w-full text-sm rounded-lg p-2 border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      darkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <option value="">All Villages</option>
                    <option value="Hunsur Town">Hunsur Town</option>
                    <option value="Bilikere">Bilikere</option>
                    <option value="Dharmapura">Dharmapura</option>
                    <option value="Hanagodu">Hanagodu</option>
                    <option value="Kattepura">Kattepura</option>
                    <option value="Gavadagere">Gavadagere</option>
                    <option value="Chikkahunsur">Chikkahunsur</option>
                    <option value="Karigala">Karigala</option>
                    <option value="Cholanahalli">Cholanahalli</option>
                  </select>
                </div>

                {/* Gender Filter */}
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">Gender (ಲಿಂಗ)</label>
                  <div className="flex space-x-2">
                    {['', 'Male', 'Female'].map((gender) => (
                      <button
                        key={gender}
                        onClick={() => setSelectedGender(gender)}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                          selectedGender === gender
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : darkMode
                            ? 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {gender === '' ? 'All' : gender}
                      </button>
                    ))}
                  </div>
                </div>

                {/* House Number */}
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">House Number (ಮನೆ ಸಂಖ್ಯೆ)</label>
                  <input
                    type="text"
                    value={houseNumberFilter}
                    placeholder="e.g. 12/A"
                    onChange={(e) => setHouseNumberFilter(e.target.value)}
                    className={`w-full text-sm rounded-lg p-2 border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      darkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  />
                </div>

                <button
                  onClick={() => triggerSearch(1)}
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-lg text-xs tracking-wider uppercase transition-all shadow-sm flex items-center justify-center space-x-2 cursor-pointer mt-4"
                >
                  <Search className="h-4 w-4" />
                  <span>Apply Search</span>
                </button>
              </div>
            </div>

            {/* Search Input & Results Grid */}
            <div className="lg:col-span-3 space-y-6">
              
              {/* Giant Transliteration Search Area */}
              <div className={`rounded-xl p-5 border transition-all ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type voter name in English or Kannada (e.g., Puttagowda, ರಮೇಶ್)..."
                    className={`w-full pl-10 pr-12 py-3 rounded-xl border-2 text-base font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      darkMode
                        ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                    }`}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center space-x-1">
                    <button
                      onClick={handleVoiceSearch}
                      className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${
                        isListening ? 'bg-red-500/15 text-red-500 animate-pulse' : 'text-slate-400'
                      }`}
                      title="Search by Voice (Kannada/English)"
                    >
                      <Mic className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => triggerSearch(1)}
                      className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      Search
                    </button>
                  </div>

                  {/* Auto-suggestions Dropdown */}
                  {showSuggestions && suggestions.length > 0 && (
                    <div className={`absolute z-15 left-0 right-0 mt-1.5 rounded-lg border shadow-lg max-h-60 overflow-y-auto ${
                      darkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-800'
                    }`}>
                      {suggestions.map((suggestion, index) => (
                        <div
                          key={index}
                          onClick={() => {
                            setSearchQuery(suggestion);
                            setShowSuggestions(false);
                            triggerSearch(1);
                          }}
                          className={`px-4 py-2 text-sm cursor-pointer hover:bg-blue-500/10 flex items-center space-x-2 transition-colors`}
                        >
                          <Search className="h-3.5 w-3.5 text-slate-400" />
                          <span className="font-medium">{suggestion}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-3.5 pt-3.5 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex items-center space-x-2 text-slate-400 font-semibold">
                    <Info className="h-4 w-4 text-amber-500" />
                    <span>Try matching names with minor typos or transliteration variants (e.g. Puttagowda, Puttagouda)</span>
                  </div>
                  <div className="flex items-center space-x-1 bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-md font-bold">
                    <span>Fuzzy Transliteration Enabled</span>
                  </div>
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs font-bold text-slate-400 uppercase">
                  Showing {electors.length} of {totalElectorsCount} voters found
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={exportToCSV}
                    className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center space-x-1 shadow-sm border border-slate-700 cursor-pointer"
                    title="Export query results to CSV"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Export CSV</span>
                  </button>

                  {user && (user.role === 'Admin' || user.role === 'Data Entry Operator') && (
                    <button
                      onClick={() => {
                        setEditingRecord(null);
                        setRecordForm({
                          serial_number: totalElectorsCount + 1,
                          house_number: '',
                          elector_name_kn: '',
                          elector_name_en: '',
                          father_husband_name_kn: '',
                          father_husband_name_en: '',
                          gender: 'Male',
                          age: 30,
                          epic_number: `KA/02/015/${210000 + Math.floor(Math.random() * 10000)}`,
                          village: 'Hunsur Town',
                          booth_number: 14,
                          polling_station: 'Government School, Hunsur',
                          part_number: 4
                        });
                        setShowAddEditModal(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center space-x-1 shadow-sm cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Voter</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Electors Table */}
              <div className={`rounded-xl border shadow-sm overflow-hidden ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                {isLoading ? (
                  <div className="p-12 text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-2"></div>
                    <p className="text-sm font-semibold text-slate-400">Loading voters from 2002 electoral roll...</p>
                  </div>
                ) : electors.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-medium">
                    No matching elector records found. Try widening your search query or removing filters.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead className={`text-xs uppercase font-bold tracking-wider ${
                        darkMode ? 'bg-slate-950 text-slate-400 border-b border-slate-800' : 'bg-slate-100 text-slate-600 border-b border-slate-200'
                      }`}>
                        <tr>
                          <th className="px-4 py-3 cursor-pointer select-none" onClick={() => { setSortBy('serial_number'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>
                            Serial <span className="text-[10px] text-blue-500">{sortBy === 'serial_number' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}</span>
                          </th>
                          <th className="px-4 py-3">Voter Name (ಕನ್ನಡ / English)</th>
                          <th className="px-4 py-3">Father / Husband</th>
                          <th className="px-4 py-3 cursor-pointer select-none" onClick={() => { setSortBy('age'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>
                            Age / Gender <span className="text-[10px] text-blue-500">{sortBy === 'age' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}</span>
                          </th>
                          <th className="px-4 py-3">House No</th>
                          <th className="px-4 py-3">Location Details</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {electors.map((e) => {
                          const isFavorite = favorites.some(fav => fav.id === e.id);
                          return (
                            <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-950/40 transition-colors">
                              <td className="px-4 py-3.5 font-bold text-xs text-slate-400">
                                #{e.serial_number}
                              </td>
                              <td className="px-4 py-3.5">
                                <p className="font-extrabold text-blue-600 dark:text-blue-400 leading-tight">{e.elector_name_kn}</p>
                                <p className="text-xs font-semibold text-slate-400">{e.elector_name_en}</p>
                              </td>
                              <td className="px-4 py-3.5 text-xs">
                                <p className="font-bold leading-tight">{e.father_husband_name_kn}</p>
                                <p className="text-slate-400">{e.father_husband_name_en}</p>
                              </td>
                              <td className="px-4 py-3.5 text-xs font-medium">
                                <span className={`px-1.5 py-0.5 rounded mr-1.5 font-bold ${
                                  e.gender === 'Male' ? 'bg-blue-500/10 text-blue-500' : 'bg-pink-500/10 text-pink-500'
                                }`}>
                                  {e.gender}
                                </span>
                                <span className="font-bold text-slate-400">{e.age} Yrs</span>
                              </td>
                              <td className="px-4 py-3.5 font-mono text-xs font-bold">
                                {e.house_number}
                              </td>
                              <td className="px-4 py-3.5 text-xs max-w-xs truncate" title={e.polling_station}>
                                <p className="font-bold">{e.village}</p>
                                <p className="text-[10px] text-slate-400">{e.polling_station}</p>
                              </td>
                              <td className="px-4 py-3.5 text-right space-x-1.5">
                                <button
                                  onClick={() => toggleFavorite(e)}
                                  className={`p-1.5 rounded-lg hover:bg-slate-100 transition-colors ${
                                    isFavorite ? 'text-red-500 bg-red-500/10' : 'text-slate-400'
                                  }`}
                                  title="Add to Favorites"
                                >
                                  <Heart className="h-4 w-4 fill-current" />
                                </button>
                                
                                <button
                                  onClick={() => handlePrintSlip(e)}
                                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-blue-500 transition-colors cursor-pointer"
                                  title="Print Elector Slip"
                                >
                                  <Printer className="h-4 w-4" />
                                </button>

                                {user && (user.role === 'Admin' || user.role === 'Data Entry Operator') && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingRecord(e);
                                        setRecordForm({ ...e });
                                        setShowAddEditModal(true);
                                      }}
                                      className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-amber-500 transition-colors cursor-pointer"
                                      title="Edit Record"
                                    >
                                      <Edit className="h-4 w-4" />
                                    </button>
                                    {user.role === 'Admin' && (
                                      <button
                                        onClick={() => handleDeleteElector(e.id)}
                                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                                        title="Delete Record"
                                      >
                                        <Trash className="h-4 w-4" />
                                      </button>
                                    )}
                                  </>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination footer */}
                <div className={`px-4 py-3.5 flex items-center justify-between border-t ${
                  darkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
                }`}>
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="text-slate-400 font-bold">Rows per page:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                      className={`text-xs rounded border p-1 ${
                        darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                      }`}
                    >
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                    </select>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1 || isLoading}
                      className="p-1.5 rounded border hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-extrabold text-slate-400 px-2">
                      Page {currentPage} of {Math.max(1, Math.ceil(totalElectorsCount / pageSize))}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(Math.ceil(totalElectorsCount / pageSize), p + 1))}
                      disabled={currentPage >= Math.ceil(totalElectorsCount / pageSize) || isLoading}
                      className="p-1.5 rounded border hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. ANALYTICS DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Top Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className={`p-5 rounded-2xl border-l-4 border-l-blue-600 border shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-300 flex items-start justify-between ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Total Electors</p>
                  <p className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.totalElectors}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 font-semibold">Hunsur Taluk Roll</p>
                </div>
                <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Users className="h-5 w-5" />
                </div>
              </div>

              <div className={`p-5 rounded-2xl border-l-4 border-l-emerald-500 border shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-300 flex items-start justify-between ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Male Voters</p>
                  <p className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.male}</p>
                  <p className="text-[10px] text-emerald-500 mt-1.5 font-bold uppercase tracking-wider">
                    {Math.round((stats.male / (stats.totalElectors || 1)) * 100)}% of total
                  </p>
                </div>
                <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl">
                  <User className="h-5 w-5" />
                </div>
              </div>

              <div className={`p-5 rounded-2xl border-l-4 border-l-pink-500 border shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-300 flex items-start justify-between ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Female Voters</p>
                  <p className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.female}</p>
                  <p className="text-[10px] text-pink-500 mt-1.5 font-bold uppercase tracking-wider">
                    {Math.round((stats.female / (stats.totalElectors || 1)) * 100)}% of total
                  </p>
                </div>
                <div className="p-2.5 bg-pink-500/10 text-pink-500 rounded-xl">
                  <User className="h-5 w-5" />
                </div>
              </div>

              <div className={`p-5 rounded-2xl border-l-4 border-l-amber-500 border shadow-md hover:shadow-lg hover:scale-[1.02] transition-all duration-300 flex items-start justify-between ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Villages Covered</p>
                  <p className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.totalVillages}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 font-semibold">Authorized Index</p>
                </div>
                <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-xl">
                  <MapPin className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Graphs row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Voters per Village - Bar Chart */}
              <div className={`lg:col-span-2 rounded-xl p-5 border shadow-sm ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <h3 className="text-sm font-bold uppercase text-slate-400 mb-4 tracking-wider">Electors Count by Hunsur Villages</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.villageStats}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                      <XAxis dataKey="village" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Age breakdown Pie Chart */}
              <div className={`rounded-xl p-5 border shadow-sm ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <h3 className="text-sm font-bold uppercase text-slate-400 mb-4 tracking-wider">Voters Age Demographic Grouping</h3>
                <div className="h-80 w-full flex flex-col justify-between">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.ageStats}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="count"
                          nameKey="ageGroup"
                        >
                          {stats.ageStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444'][index % 4]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center flex-wrap gap-3 text-xs font-semibold">
                    {stats.ageStats.map((item, index) => (
                      <div key={item.ageGroup} className="flex items-center space-x-1">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'][index % 4] }}></span>
                        <span>{item.ageGroup} Yrs ({item.count})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Audit Logs / Activity Row */}
            <div className={`rounded-xl p-5 border shadow-sm ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <h3 className="text-sm font-bold uppercase text-slate-400 mb-4 tracking-wider flex items-center space-x-1.5">
                <Database className="h-4 w-4 text-blue-500" />
                <span>Recent Roll Operations & Audit Trails</span>
              </h3>
              <div className="space-y-3.5">
                {stats.recentActions && stats.recentActions.length > 0 ? (
                  stats.recentActions.map((log) => (
                    <div key={log.id} className="text-xs border-l-2 border-blue-500 pl-3.5 py-1 flex justify-between items-start">
                      <div>
                        <p className="font-extrabold text-blue-600 dark:text-blue-400">{log.action}</p>
                        <p className="text-slate-400 mt-0.5">{log.details}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="bg-slate-100 dark:bg-slate-800 text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded text-slate-400 mr-2">
                          {log.user_role}
                        </span>
                        <span className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400 text-xs">No audit entries logged yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. FAVORITES TAB */}
        {activeTab === 'favorites' && (
          <div className={`rounded-xl p-6 border shadow-sm ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <h3 className="text-base font-extrabold uppercase mb-4 tracking-wider flex items-center space-x-2">
              <Heart className="h-5 w-5 text-red-500 fill-current" />
              <span>Bookmarked Favorite Electors ({favorites.length})</span>
            </h3>

            {favorites.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-medium">
                No voters have been bookmarked yet. Toggle the heart icon on any voter search row to keep track of them here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favorites.map((fav) => (
                  <div key={fav.id} className={`rounded-lg p-4 border flex flex-col justify-between transition-colors ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-lg font-extrabold text-blue-600 dark:text-blue-400 leading-none">{fav.elector_name_kn}</p>
                          <p className="text-xs font-semibold text-slate-400 mt-1">{fav.elector_name_en}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mt-4 text-xs border-t border-b py-2 my-3 dark:border-slate-800">
                        <p className="text-slate-400">Guardian: <strong className="text-slate-700 dark:text-slate-200">{fav.father_husband_name_en}</strong></p>
                        <p className="text-slate-400">House No: <strong className="text-slate-700 dark:text-slate-200">{fav.house_number}</strong></p>
                        <p className="text-slate-400">Age: <strong className="text-slate-700 dark:text-slate-200">{fav.age} Yrs</strong></p>
                        <p className="text-slate-400">Gender: <strong className="text-slate-700 dark:text-slate-200">{fav.gender}</strong></p>
                      </div>

                      <p className="text-xs text-slate-400 leading-tight">
                        <strong>Station:</strong> {fav.polling_station} ({fav.village})
                      </p>
                    </div>

                    <div className="flex justify-between items-center mt-4 pt-3 border-t dark:border-slate-800">
                      <button
                        onClick={() => toggleFavorite(fav)}
                        className="text-xs font-bold text-red-500 hover:text-red-600 flex items-center space-x-1 cursor-pointer"
                      >
                        <Trash className="h-3.5 w-3.5" />
                        <span>Remove Favorite</span>
                      </button>

                      <button
                        onClick={() => handlePrintSlip(fav)}
                        className="text-xs font-bold text-blue-500 hover:text-blue-600 flex items-center space-x-1 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Print Slip</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 4. SEARCH HISTORIC QUERIES LOG TAB */}
        {activeTab === 'history' && (
          <div className={`rounded-xl p-6 border shadow-sm ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <h3 className="text-base font-extrabold uppercase mb-4 tracking-wider flex items-center space-x-2">
              <History className="h-5 w-5 text-blue-500" />
              <span>Search History Logs</span>
            </h3>

            {searchHistory.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-medium">
                No searches logged yet. Search keywords will show up here.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {searchHistory.map((item) => (
                  <div key={item.id} className="py-3 flex justify-between items-center hover:bg-slate-950/10 px-3 rounded-lg transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg">
                        <Search className="h-4 w-4 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                          {item.query}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Searched on {new Date(item.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSearchQuery(item.query);
                        setActiveTab('search');
                        triggerSearch(1);
                      }}
                      className="text-xs bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer"
                    >
                      Search Again
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. ADMIN HUB TAB (OCR PDF Upload, Backup DB, Record Editing, Duplicate detection) */}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            
            {/* Split layout: OCR Zone & Database Settings */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Drag & Drop Scanned Electoral Roll PDF Upload */}
              <div className={`lg:col-span-2 rounded-xl p-5 border shadow-sm ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <h3 className="text-sm font-bold uppercase text-slate-400 mb-4 tracking-wider flex items-center space-x-2">
                  <Upload className="h-4 w-4 text-blue-500" />
                  <span>Gemini AI OCR Roll Import Pipeline</span>
                </h3>

                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                    darkMode
                      ? 'border-slate-800 bg-slate-950/40 hover:bg-slate-950/80 hover:border-blue-500'
                      : 'border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-blue-500'
                  }`}
                >
                  <input
                    type="file"
                    id="ocr-file-upload"
                    className="hidden"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                  />
                  <label htmlFor="ocr-file-upload" className="cursor-pointer">
                    <div className="bg-blue-600/10 text-blue-500 p-4 rounded-full w-14 h-14 mx-auto flex items-center justify-center mb-3 shadow-inner">
                      <FileText className="h-7 w-7" />
                    </div>
                    <p className="font-extrabold text-sm mb-1 text-slate-800 dark:text-slate-200">
                      Drag and drop scanned roll PDF or page image
                    </p>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Supports Kannada Electoral roll sheets, PDFs, PNG, JPG files. Max 10MB.
                    </p>
                  </label>
                </div>

                {uploadFile && (
                  <div className="mt-4 p-3 bg-blue-500/5 rounded-lg flex items-center justify-between border dark:border-slate-800 text-xs">
                    <div className="flex items-center space-x-2">
                      <FileText className="h-4 w-4 text-blue-500" />
                      <span className="font-bold truncate max-w-xs">{uploadFile.name}</span>
                      <span className="text-slate-400 font-medium">({Math.round(uploadFile.size / 1024)} KB)</span>
                    </div>
                    <button
                      onClick={() => setUploadFile(null)}
                      className="text-red-500 hover:text-red-600 font-bold"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {isUploading && (
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-blue-500 animate-pulse flex items-center space-x-1">
                        <span>Gemini AI is reading Kannada Roll & Transliterating Names...</span>
                      </span>
                      <span className="font-bold text-slate-400">{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {uploadMessage.text && (
                  <div className={`mt-4 p-4 rounded-lg text-xs font-semibold flex items-start space-x-2 ${
                    uploadMessage.type === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                  }`}>
                    {uploadMessage.type === 'success' ? (
                      <Check className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                    )}
                    <span>{uploadMessage.text}</span>
                  </div>
                )}

                <div className="flex justify-end mt-4">
                  <button
                    onClick={handleFileUploadSubmit}
                    disabled={isUploading || !uploadFile}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold px-5 py-2 rounded-lg text-xs tracking-wider uppercase transition-all shadow-sm flex items-center space-x-2 cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Run AI OCR & Import</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Database Operations & AI Duplicate Finder */}
              <div className={`rounded-xl p-5 border shadow-sm ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <h3 className="text-sm font-bold uppercase text-slate-400 mb-4 tracking-wider flex items-center space-x-2">
                  <Database className="h-4 w-4 text-blue-500" />
                  <span>Administrative Database Tools</span>
                </h3>

                <div className="space-y-4">
                  {/* Backup Database */}
                  <div className="border-b pb-3.5 last:border-b-0 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Electoral Database Backup</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 mb-2.5">Download full SQLite `.db` file containing all search logs and voter records.</p>
                    <a
                      href="/api/admin/db-backup"
                      className="inline-flex bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-lg text-[10px] tracking-wider uppercase transition-colors items-center space-x-1.5 shadow-sm border border-slate-700 cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5 text-blue-400" />
                      <span>Download Backup DB</span>
                    </a>
                  </div>

                  {/* Run Duplicate Detection */}
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200">AI Duplicate Voter Detector</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 mb-2.5">Uses Gemini intelligence to analyze similar English/Kannada spelling duplicates.</p>
                    <button
                      onClick={handleDetectDuplicates}
                      disabled={isDetectingDuplicates}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-[10px] tracking-wider uppercase transition-colors flex items-center space-x-1.5 shadow-sm cursor-pointer"
                    >
                      {isDetectingDuplicates ? (
                        <span className="inline-block animate-spin rounded-full h-3.5 w-3.5 border-2 border-slate-900 border-t-transparent"></span>
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                      <span>Run AI Duplicate Check</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Duplicate Detection Outputs */}
            {duplicateMatches.length > 0 && (
              <div className={`rounded-xl p-5 border shadow-sm ${
                darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}>
                <h4 className="text-xs font-extrabold uppercase text-amber-500 mb-4 tracking-widest flex items-center space-x-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Potential Duplicate Matches Found by AI ({duplicateMatches.length})</span>
                </h4>

                <div className="space-y-3.5">
                  {duplicateMatches.map((match, i) => (
                    <div key={i} className="p-4 rounded-lg bg-red-500/5 border border-red-500/10 text-xs flex justify-between items-center gap-4">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          Elector #{match.id1} and Elector #{match.id2}
                        </p>
                        <p className="text-slate-400 mt-1"><strong>Reason:</strong> {match.reason}</p>
                      </div>
                      <div className="text-right">
                        <span className="bg-red-500/10 text-red-500 font-extrabold px-2 py-1 rounded text-[10px]">
                          Score: {Math.round(match.score * 100)}% Match
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Add & Edit Modal */}
      {showAddEditModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-2xl rounded-xl p-6 shadow-xl border relative ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <button
              onClick={() => setShowAddEditModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-500 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-base font-extrabold uppercase tracking-wider mb-4 text-blue-600 dark:text-blue-400">
              {editingRecord ? 'Edit Elector Record' : 'Create New 2002 Voter Elector'}
            </h3>

            <form onSubmit={handleSaveElector} className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Serial Number</label>
                <input
                  type="number"
                  required
                  value={recordForm.serial_number || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, serial_number: Number(e.target.value) })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">House Number</label>
                <input
                  type="text"
                  required
                  value={recordForm.house_number || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, house_number: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Elector Name (Kannada)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ಪುಟ್ಟಗೌಡ"
                  value={recordForm.elector_name_kn || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, elector_name_kn: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">English Transliteration</label>
                <input
                  type="text"
                  placeholder="e.g. Puttagowda"
                  value={recordForm.elector_name_en || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, elector_name_en: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
                <p className="text-[9px] text-slate-400 mt-1">Leave blank to let AI auto-transliterate on save.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Father / Husband Name (Kannada)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ದೇವೇಗೌಡ"
                  value={recordForm.father_husband_name_kn || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, father_husband_name_kn: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Father / Husband (English)</label>
                <input
                  type="text"
                  placeholder="e.g. Devegowda"
                  value={recordForm.father_husband_name_en || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, father_husband_name_en: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Gender</label>
                <select
                  value={recordForm.gender}
                  onChange={(e) => setRecordForm({ ...recordForm, gender: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Age</label>
                <input
                  type="number"
                  required
                  value={recordForm.age || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, age: Number(e.target.value) })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Village Name</label>
                <select
                  value={recordForm.village}
                  onChange={(e) => setRecordForm({ ...recordForm, village: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <option value="Hunsur Town">Hunsur Town</option>
                  <option value="Bilikere">Bilikere</option>
                  <option value="Dharmapura">Dharmapura</option>
                  <option value="Hanagodu">Hanagodu</option>
                  <option value="Kattepura">Kattepura</option>
                  <option value="Gavadagere">Gavadagere</option>
                  <option value="Chikkahunsur">Chikkahunsur</option>
                  <option value="Karigala">Karigala</option>
                  <option value="Cholanahalli">Cholanahalli</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-400 mb-1">Polling Station (ಮತದಾನ ಕೇಂದ್ರ)</label>
                <input
                  type="text"
                  required
                  value={recordForm.polling_station || ''}
                  onChange={(e) => setRecordForm({ ...recordForm, polling_station: e.target.value })}
                  className={`w-full text-xs rounded-lg p-2 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div className="col-span-2 flex justify-end space-x-2 mt-4 pt-4 border-t dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddEditModal(false)}
                  className="px-4 py-2 text-xs font-bold rounded-lg border hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-sm cursor-pointer"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
    )}

      {/* Login Modal Gateway */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-xl p-6 shadow-xl border relative ${
            darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-500 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center mb-6">
              <div className="bg-blue-600/15 p-3 rounded-full w-12 h-12 mx-auto flex items-center justify-center mb-2">
                <Lock className="h-6 w-6 text-blue-500" />
              </div>
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Electoral Officer Access</h3>
              <p className="text-xs text-slate-400 mt-1">Provide credentials to manage records, backups and OCR.</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5">Username</label>
                <input
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className={`w-full text-xs rounded-lg p-2.5 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className={`w-full text-xs rounded-lg p-2.5 border focus:outline-none ${
                    darkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>

              {loginError && (
                <p className="text-xs text-red-500 font-semibold">{loginError}</p>
              )}

              <div className="bg-blue-500/5 p-3 rounded-lg border dark:border-slate-800 text-[10px] text-slate-400 space-y-1">
                <p className="font-bold text-blue-500">Demo Officer Accounts:</p>
                <p>• Admin: <span className="font-mono font-bold select-all">admin</span> / <span className="font-mono font-bold select-all">admin123</span></p>
                <p>• Operator: <span className="font-mono font-bold select-all">operator</span> / <span className="font-mono font-bold select-all">operator123</span></p>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-lg text-xs tracking-wider uppercase transition-all shadow-sm cursor-pointer"
              >
                Sign In
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Agentic AI Floating Assistant */}
      <div className="fixed bottom-6 right-6 z-40 font-sans">
        {!isAgentOpen ? (
          <button
            onClick={() => {
              setIsAgentOpen(true);
              speakText("Hello! I am your AI assistant. How can I help you manage the Hunsur electoral roll today?");
            }}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group relative cursor-pointer border border-white/10"
            id="ai-agent-trigger-btn"
          >
            <div className="absolute inset-0 rounded-full bg-indigo-600/30 animate-ping duration-1000 -z-10" />
            <Brain className="h-6 w-6 group-hover:rotate-12 transition-transform" />
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-slate-950">AI</span>
            
            {/* Tooltip */}
            <span className="absolute right-16 scale-0 group-hover:scale-100 transition-all duration-200 origin-right bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg whitespace-nowrap shadow-md pointer-events-none border border-slate-800">
              Voice Assistant / ವಾಯ್ಸ್ ಸಹಾಯಕ
            </span>
          </button>
        ) : (
          <div className={`w-96 h-[500px] flex flex-col rounded-2xl shadow-2xl border transition-all duration-300 overflow-hidden ${
            darkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
          }`} id="ai-agent-panel">
            {/* Panel Header */}
            <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shadow-md">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-amber-300 animate-pulse" />
                <div>
                  <h4 className="font-extrabold text-xs tracking-wider uppercase">Electoral AI Assistant</h4>
                  <p className="text-[10px] text-blue-100 font-medium">Hunsur Taluk Agent</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-1.5">
                {/* Language Toggle */}
                <div className="flex bg-blue-700/50 rounded-lg p-0.5 text-[9px] font-bold mr-1">
                  <button
                    onClick={() => setAgentMicLang('en-IN')}
                    className={`px-1.5 py-0.5 rounded transition-colors ${agentMicLang === 'en-IN' ? 'bg-white text-blue-600' : 'text-blue-200 hover:text-white'}`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setAgentMicLang('kn-IN')}
                    className={`px-1.5 py-0.5 rounded transition-colors ${agentMicLang === 'kn-IN' ? 'bg-white text-blue-600' : 'text-blue-200 hover:text-white'}`}
                  >
                    ಕನ್ನಡ
                  </button>
                </div>

                {/* TTS Toggle */}
                <button
                  onClick={() => {
                    const next = !ttsEnabled;
                    setTtsEnabled(next);
                    if (!next) window.speechSynthesis.cancel();
                  }}
                  className={`p-1.5 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer ${ttsEnabled ? 'text-amber-300' : 'text-blue-300'}`}
                  title={ttsEnabled ? "Mute Speech" : "Enable Speech"}
                >
                  <Volume2 className="h-4 w-4" />
                </button>

                {/* Close Button */}
                <button
                  onClick={() => {
                    setIsAgentOpen(false);
                    window.speechSynthesis.cancel();
                  }}
                  className="p-1.5 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages Body */}
            <div className={`flex-1 p-3 overflow-y-auto space-y-3 text-xs ${
              darkMode ? 'bg-slate-950' : 'bg-slate-50'
            }`}>
              {agentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] ${
                    msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                  }`}
                >
                  <div className={`p-2.5 rounded-xl shadow-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : darkMode
                        ? 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                  }`}>
                    {msg.text}
                  </div>
                  
                  {msg.actionTriggered && (
                    <span className="text-[9px] font-bold text-emerald-500 mt-1 flex items-center space-x-1 uppercase tracking-wider">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping inline-block mr-1" />
                      {msg.actionTriggered}
                    </span>
                  )}
                  
                  <span className="text-[9px] text-slate-500 mt-0.5">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}

              {agentStatus === 'processing' && (
                <div className="flex items-center space-x-2 text-slate-400 text-[10px] italic">
                  <div className="flex space-x-1">
                    <span className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span>Agent is executing command...</span>
                </div>
              )}
            </div>

            {/* Listening State Overlay */}
            {agentStatus === 'listening' && (
              <div className="px-4 py-3 bg-red-600/10 border-t border-red-500/20 flex flex-col items-center justify-center space-y-2 animate-pulse">
                <div className="flex items-center space-x-2 text-red-500 font-bold text-xs">
                  <div className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                  <span>Listening... speak clearly now ({agentMicLang === 'kn-IN' ? 'Kannada' : 'English'})</span>
                </div>
                <p className="text-[10px] text-slate-400">Press the mic button again to stop and submit.</p>
              </div>
            )}

            {/* Bottom Controls */}
            <div className={`p-2.5 border-t flex items-center space-x-2 ${
              darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              {/* Mic Input Button */}
              <button
                onClick={handleAgentMicToggle}
                className={`p-2.5 rounded-xl transition-all relative cursor-pointer ${
                  agentStatus === 'listening'
                    ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/20'
                    : 'bg-blue-600/10 text-blue-600 hover:bg-blue-600/20'
                }`}
                title="Speak to Agent"
                id="agent-mic-btn"
              >
                <Mic className="h-4 w-4" />
              </button>

              {/* Text Input */}
              <input
                type="text"
                placeholder={agentStatus === 'listening' ? "Speak or type command..." : "Type command (e.g. Find Ramesh)..."}
                value={agentInput}
                onChange={(e) => setAgentInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    sendAgentCommand(agentInput);
                  }
                }}
                className={`flex-1 text-xs rounded-xl p-2 focus:outline-none border ${
                  darkMode
                    ? 'bg-slate-950 border-slate-800 focus:border-indigo-500 text-slate-100'
                    : 'bg-slate-50 border-slate-200 focus:border-blue-500 text-slate-800'
                }`}
                disabled={agentStatus === 'listening'}
              />

              {/* Send Button */}
              <button
                onClick={() => sendAgentCommand(agentInput)}
                disabled={!agentInput.trim() || agentStatus === 'listening'}
                className="p-2 text-blue-600 hover:text-blue-500 disabled:text-slate-400 cursor-pointer"
              >
                <Send className="h-4 w-4 animate-pulse" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
