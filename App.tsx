import React, { useState, useMemo, useEffect, useRef } from 'react';
import { DISEASE_LIST, CATEGORIES, getDiseasesByCategory, KEYWORDS, CATEGORY_SYMPTOMS } from './constants';
import { DiseaseInfo, ChatMessage } from './types';
import { fetchDiseaseInfo, getChatSession, suggestNewDiseases } from './services/geminiService';
import { NeuButton, NeuCard, NeuInput, NeuModal, NeuChatBubble } from './components/NeuComponents';
import { Chat, GenerateContentResponse } from '@google/genai';

const App: React.FC = () => {
  // UI Configuration State (For Dev Page 2)
  const [uiConfig, setUiConfig] = useState({
    appTitle: 'Medas+',
    accentColor: '#4a5568', // Default text color
    searchPlaceholder: 'Search for a disease...',
    symptomCheckerLabel: 'NEW AI SYMPTOM CHECKER',
    btnText_AutoFill: 'AI AUTOFILL (ADD 20 DISEASES)',
    enableChatbot: true,
    enableGames: true,
    enableEasterEggs: true,
    footerText: 'MEDAS+ v2.0.7 • Neumorphic Medical Database'
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedDisease, setSelectedDisease] = useState<string | null>(null);
  const [diseaseData, setDiseaseData] = useState<DiseaseInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Developer Mode & Custom Diseases
  // Initialized safely from localStorage
  const [customDiseases, setCustomDiseases] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('medas_custom_diseases');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load custom diseases", e);
      return [];
    }
  });

  const [deletedDiseases, setDeletedDiseases] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('medas_deleted_diseases');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load deleted diseases", e);
      return [];
    }
  });
  
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);
  
  // Dev Inspector State
  const [devSearchTerm, setDevSearchTerm] = useState('');
  const [devResultData, setDevResultData] = useState<DiseaseInfo | null>(null);
  const [devLoading, setDevLoading] = useState(false);
  const [autoAddLoading, setAutoAddLoading] = useState(false);
  
  // Dev Database Management State
  const [manageSearchTerm, setManageSearchTerm] = useState('');
  const [activeDevTab, setActiveDevTab] = useState<'all' | 'recent'>('all');

  // Developer Authentication State (DB Manager)
  const [logoClicks, setLogoClicks] = useState(0);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authId, setAuthId] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authError, setAuthError] = useState('');

  // UI Editor Authentication State (Dev Page 2)
  const [isUiAuthOpen, setIsUiAuthOpen] = useState(false);
  const [isUiEditorOpen, setIsUiEditorOpen] = useState(false);
  const [uiAuthId, setUiAuthId] = useState('');
  const [uiAuthPass, setUiAuthPass] = useState('');
  const [uiAuthError, setUiAuthError] = useState('');

  // Easter Egg Hint State
  const [showEasterEggHint, setShowEasterEggHint] = useState(false);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Chatbot State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'model', text: "Hello! I'm Medas+. Describe your symptoms, and I can help guide you." }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatThinking, setIsChatThinking] = useState(false);
  const chatSessionRef = useRef<Chat | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Easter Egg Game State
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [gameScore, setGameScore] = useState(0);
  const [gameHighScore, setGameHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const [currentMilestone, setCurrentMilestone] = useState<string | null>(null);
  const milestoneTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // New Easter Egg State
  const [isXrayMode, setIsXrayMode] = useState(false);
  
  // Confetti State
  const [particles, setParticles] = useState<{x:number, y:number, color:string, speedX:number, speedY:number}[]>([]);

  // Local Cache for Diseases
  const diseaseCache = useRef<Record<string, DiseaseInfo>>({});

  // Game Refs (Mutable state for performance loop)
  const gameState = useRef({
    playerY: 150,
    velocity: 0,
    isJumping: false,
    rotation: 0, // Geometry dash style rotation
    obstacles: [] as { x: number, type: 'virus' | 'burger' | 'syringe' | 'pill' | 'ambulance' }[],
    particles: [] as { x: number, y: number, speed: number, size: number }[],
    frame: 0,
    score: 0,
    speed: 7, // Faster start like GD
    lastSpawnFrame: 0
  });

  // Persistence Effects
  useEffect(() => {
    try {
      localStorage.setItem('medas_custom_diseases', JSON.stringify(customDiseases));
    } catch (e) {
      console.error("Failed to save custom diseases", e);
    }
  }, [customDiseases]);

  useEffect(() => {
    try {
      localStorage.setItem('medas_deleted_diseases', JSON.stringify(deletedDiseases));
    } catch (e) {
      console.error("Failed to save deleted diseases", e);
    }
  }, [deletedDiseases]);

  // SPECIAL TRIGGERS (Games & Dev Editors)
  useEffect(() => {
    const term = searchTerm.toLowerCase().trim();
    
    // UI Editor Trigger
    if (term === 'd edit') {
      setIsUiAuthOpen(true);
      setSearchTerm('');
      return;
    }

    if (uiConfig.enableGames && term === 'medas run') {
      setIsGameOpen(true);
      setSearchTerm('');
      setIsGameOver(false);
      gameState.current = { playerY: 150, velocity: 0, isJumping: false, rotation: 0, obstacles: [], particles: [], frame: 0, score: 0, speed: 7, lastSpawnFrame: 0 };
    } else if (uiConfig.enableEasterEggs && term === 'medas xray') {
      setIsXrayMode(prev => !prev);
      setSearchTerm('');
    } else if (uiConfig.enableEasterEggs && (term === 'medas party' || term === 'celebrate')) {
      triggerConfetti();
      setSearchTerm('');
    }
  }, [searchTerm, uiConfig.enableGames, uiConfig.enableEasterEggs]);

  const triggerConfetti = () => {
    const colors = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];
    const newParticles = [];
    for(let i=0; i<100; i++) {
      newParticles.push({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: (Math.random() - 0.5) * 20,
        speedY: (Math.random() - 0.5) * 20,
      });
    }
    setParticles(newParticles);
  };

  useEffect(() => {
    if (particles.length === 0) return;
    const interval = setInterval(() => {
      setParticles(prev => prev.map(p => ({
        ...p,
        x: p.x + p.speedX,
        y: p.y + p.speedY,
        speedY: p.speedY + 0.5 // gravity
      })).filter(p => p.y < window.innerHeight));
    }, 30);
    return () => clearInterval(interval);
  }, [particles]);

  const handleJump = () => {
    // Only jump if on ground
    if (gameState.current.playerY >= 148) {
      // Snappy jump logic
      gameState.current.velocity = -16; 
      gameState.current.isJumping = true;
    }
  };

  // Spacebar support for Game
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isGameOpen) {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
          e.preventDefault();
          if (isGameOver) {
             handleGameRestart();
          } else {
             handleJump();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameOpen, isGameOver]);

  // GAME LOOP
  useEffect(() => {
    if (!isGameOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = () => {
      if (isGameOver) return;

      const state = gameState.current;
      state.frame++;
      state.score += 0.15; // Faster scoring
      setGameScore(Math.floor(state.score));

      // Milestone Logic (Every 100 points)
      if (Math.floor(state.score) > 0 && Math.floor(state.score) % 100 === 0 && Math.floor(state.score) !== parseInt(currentMilestone?.split('-')[1] || '0')) {
        const randomDisease = DISEASE_LIST[Math.floor(Math.random() * DISEASE_LIST.length)];
        setCurrentMilestone(`${randomDisease}`);
        if (milestoneTimeoutRef.current) clearTimeout(milestoneTimeoutRef.current);
        milestoneTimeoutRef.current = setTimeout(() => setCurrentMilestone(null), 3000);
      }

      // Clear Canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Grid Background (Geometry Dash style)
      ctx.strokeStyle = '#1a202c';
      ctx.lineWidth = 1;
      const gridSize = 40;
      const offset = (state.frame * state.speed * 0.5) % gridSize;
      for (let x = -offset; x < canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }


      // --- Physics ---
      state.playerY += state.velocity;
      state.velocity += 1.2; // Gravity

      // Rotation logic
      if (state.isJumping) {
        state.rotation += 0.15;
      } else {
        // Snap to nearest 90 deg when on ground
        const snap = Math.round(state.rotation / (Math.PI/2)) * (Math.PI/2);
        state.rotation = state.rotation * 0.8 + snap * 0.2;
      }

      // Ground collision
      if (state.playerY > 150) {
        state.playerY = 150;
        state.velocity = 0;
        state.isJumping = false;
      }

      // Speed up
      if (state.frame % 500 === 0) state.speed += 0.5;

      // --- Particles ---
      if (state.isJumping) {
         state.particles.push({
           x: 50,
           y: state.playerY + 20,
           speed: Math.random() * 2,
           size: Math.random() * 5
         });
      }
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x -= state.speed;
        p.size *= 0.9; // shrink
        ctx.fillStyle = `rgba(255, 255, 255, 0.5)`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        if (p.size < 0.5) state.particles.splice(i, 1);
      }

      // --- Obstacles ---
      const minGap = 50; 
      const spawnChance = 0.02 + (state.speed * 0.001);
      const lastSpawn = state.lastSpawnFrame || 0;
      
      if (state.frame - lastSpawn > minGap && Math.random() < spawnChance) { 
          const types = ['virus', 'burger', 'syringe', 'pill', 'ambulance'] as const;
          state.obstacles.push({
            x: canvas.width,
            type: types[Math.floor(Math.random() * types.length)]
          });
          state.lastSpawnFrame = state.frame;
      }

      // Move & Draw Obstacles
      for (let i = state.obstacles.length - 1; i >= 0; i--) {
        const obs = state.obstacles[i];
        obs.x -= state.speed;

        // Draw Obstacle
        ctx.font = "30px Arial";
        let emoji = '🦠';
        if (obs.type === 'burger') emoji = '🍔';
        if (obs.type === 'syringe') emoji = '💉';
        if (obs.type === 'pill') emoji = '💊';
        if (obs.type === 'ambulance') emoji = '🚑';
        
        ctx.fillText(emoji, obs.x, 175); 

        // Collision (AABB)
        // Hitbox reduced slightly for better feel
        if (
          50 < obs.x + 20 &&
          50 + 20 > obs.x + 5 &&
          state.playerY < 175 + 20 &&
          state.playerY + 20 > 175 - 10 
        ) {
          setIsGameOver(true);
          if (Math.floor(state.score) > gameHighScore) {
            setGameHighScore(Math.floor(state.score));
          }
          cancelAnimationFrame(requestRef.current);
          return; 
        }

        if (obs.x < -50) state.obstacles.splice(i, 1);
      }

      // --- Draw Player (Cube) ---
      ctx.save();
      ctx.translate(50 + 15, state.playerY + 15); // Center pivot
      ctx.rotate(state.rotation);
      ctx.fillStyle = '#ef4444'; // Red cube
      ctx.fillRect(-15, -15, 30, 30);
      // Medical cross
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-5, -10, 10, 20);
      ctx.fillRect(-10, -5, 20, 10);
      ctx.restore();

      // --- Draw Floor ---
      ctx.beginPath();
      ctx.moveTo(0, 185);
      ctx.lineTo(canvas.width, 185);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Milestone Text Effect
      if (currentMilestone) {
         ctx.font = "bold 20px Arial";
         ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
         ctx.textAlign = "center";
         ctx.fillText(`CLEARED: ${currentMilestone}`, canvas.width / 2, 50);
         ctx.textAlign = "left"; // reset
      }
      
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(requestRef.current);
  }, [isGameOpen, isGameOver, gameHighScore, currentMilestone]);

  const handleGameRestart = () => {
    gameState.current = {
      playerY: 150,
      velocity: 0,
      isJumping: false,
      rotation: 0,
      obstacles: [],
      particles: [],
      frame: 0,
      score: 0,
      speed: 7,
      lastSpawnFrame: 0
    };
    setIsGameOver(false);
  };

  // Helper to infer symptoms for list view
  const getInferredSymptoms = (diseaseName: string) => {
    const lowerName = diseaseName.toLowerCase();
    
    // Check against keywords to find category
    for (const [cat, keys] of Object.entries(KEYWORDS)) {
      if (keys.some(k => lowerName.includes(k))) {
        return CATEGORY_SYMPTOMS[cat];
      }
    }
    return "Tap to see full symptom analysis...";
  };


  // Initialize Chat Session
  useEffect(() => {
    if (isChatOpen && uiConfig.enableChatbot && !chatSessionRef.current) {
      try {
        chatSessionRef.current = getChatSession();
      } catch (e) {
        console.error("Failed to init chat", e);
      }
    }
  }, [isChatOpen, uiConfig.enableChatbot]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatOpen]);

  // Compute All Active Diseases (Custom + Static - Deleted)
  const allDiseases = useMemo(() => {
    // Combine lists, putting custom first
    const rawList = [...customDiseases, ...DISEASE_LIST];
    
    // Use Set to ensure uniqueness (prevents React key errors)
    const uniqueList = Array.from(new Set(rawList));
    
    // Filter out deleted items
    return uniqueList.filter(d => !deletedDiseases.includes(d));
  }, [customDiseases, deletedDiseases]);

  // Filter diseases based on search and category for Main View
  const filteredDiseases = useMemo(() => {
    let baseList = allDiseases;

    if (selectedCategory) {
      baseList = getDiseasesByCategory(selectedCategory, allDiseases);
    }

    if (searchTerm) {
      baseList = baseList.filter(d => 
        d.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // If no search term and no category, limit for performance
    if (!searchTerm && !selectedCategory) {
      return baseList.slice(0, 200);
    }

    return baseList;
  }, [searchTerm, allDiseases, selectedCategory]);

  // Filter diseases for Developer Management View
  const managedDiseasesList = useMemo(() => {
    // Determine source list
    let list = activeDevTab === 'recent' ? customDiseases : allDiseases;
    
    // Filter deleted if we are in 'All' view (since custom list acts as a source of truth for itself)
    if (activeDevTab === 'all') {
       list = list.filter(d => !deletedDiseases.includes(d));
    }

    if (manageSearchTerm.trim()) {
      list = list.filter(d => d.toLowerCase().includes(manageSearchTerm.toLowerCase()));
    }
    
    // Use [...list].sort() to avoid mutating the source array in place
    // If 'recent', preserve insertion order (newest first), otherwise sort alphabetically
    return activeDevTab === 'recent' ? list : [...list].sort(); 
  }, [allDiseases, customDiseases, deletedDiseases, manageSearchTerm, activeDevTab]);

  const handleSelectDisease = async (disease: string) => {
    setSelectedDisease(disease);
    
    // Optimistic UI / Cache Check
    if (diseaseCache.current[disease]) {
      setDiseaseData(diseaseCache.current[disease]);
      setLoading(false);
      window.scrollTo(0, 0);
      return;
    }

    setLoading(true);
    setError(null);
    setDiseaseData(null);
    window.scrollTo(0, 0);

    try {
      const data = await fetchDiseaseInfo(disease);
      diseaseCache.current[disease] = data; // Cache it
      setDiseaseData(data);
    } catch (err) {
      setError("Failed to load disease information. Please check your connection or try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handlePrefetch = async (disease: string) => {
    if (!diseaseCache.current[disease]) {
      try {
        const data = await fetchDiseaseInfo(disease);
        diseaseCache.current[disease] = data;
      } catch (e) {
        // Silent fail on prefetch
      }
    }
  };

  const handleBack = () => {
    setSelectedDisease(null);
    setDiseaseData(null);
    setError(null);
  };

  // Logo interaction for Dev Access (DB Manager)
  const handleLogoClick = () => {
    handleBack(); // Always go home on click
    
    const nextClicks = logoClicks + 1;
    setLogoClicks(nextClicks);

    // Reduced threshold to 5 for easier access
    if (nextClicks >= 5) {
      setIsAuthModalOpen(true);
      setLogoClicks(0); // Reset counter
    }
  };

  // Easter Egg Hint Logic: Show ONLY after 6000ms hover
  const handleMouseEnterPlus = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    if (uiConfig.enableEasterEggs) {
      hoverTimeoutRef.current = setTimeout(() => {
        setShowEasterEggHint(true);
      }, 6000); // 6 seconds delay
    }
  };

  const handleMouseLeavePlus = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setShowEasterEggHint(false);
  };

  const handlePlusClick = () => {
    if (!uiConfig.enableEasterEggs) return;
    // For mobile or click interaction
    if (showEasterEggHint) {
      setShowEasterEggHint(false);
    } else {
      setShowEasterEggHint(true);
      setTimeout(() => setShowEasterEggHint(false), 6700);
    }
  };

  const handleCategoryClick = (category: string) => {
    if (selectedCategory === category) {
      setSelectedCategory(null); // Toggle off
    } else {
      setSelectedCategory(category);
      setSearchTerm(''); // Optional: clear search when switching categories
    }
  };

  // DB Manager Login
  const handleDevLogin = () => {
    const CREDENTIALS: Record<string, string> = {
      "Devansh": "DEVANSH",
      "Raja": "RAJA",
      "Hunar": "HUNNUBHAI"
    };

    if (CREDENTIALS[authId] && CREDENTIALS[authId] === authPass) {
      setIsAuthModalOpen(false);
      setIsDevModalOpen(true); // Open the actual dev modal
      // Clear credentials
      setAuthId('');
      setAuthPass('');
      setAuthError('');
    } else {
      setAuthError("Invalid Developer ID or Password");
    }
  };

  // UI Editor Login
  const handleUiLogin = () => {
    const CREDENTIALS: Record<string, string> = {
      "Devansh": "DEVANSH",
      "Raja": "RAJA",
      "Hunar": "HUNNUBHAI"
    };

    if (CREDENTIALS[uiAuthId] && CREDENTIALS[uiAuthId] === uiAuthPass) {
      setIsUiAuthOpen(false);
      setIsUiEditorOpen(true);
      setUiAuthId('');
      setUiAuthPass('');
      setUiAuthError('');
    } else {
      setUiAuthError("Access Denied: Invalid Credentials");
    }
  };

  // Dev Inspector Fetch
  const handleDevFetch = async () => {
    if (!devSearchTerm.trim()) return;
    setDevLoading(true);
    setDevResultData(null);
    try {
      const data = await fetchDiseaseInfo(devSearchTerm);
      setDevResultData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setDevLoading(false);
    }
  };

  // Handle Auto Add 20 Diseases
  const handleAutoAddDiseases = async () => {
    setAutoAddLoading(true);
    try {
      // Ask AI for 20 new diseases, strictly excluding current list
      const newNames = await suggestNewDiseases(allDiseases);
      
      // Robust filtering: check uniqueness case-insensitively
      const currentLower = new Set([...customDiseases, ...DISEASE_LIST, ...deletedDiseases].map(d => d.toLowerCase()));
      
      const validNewNames = newNames.filter(name => !currentLower.has(name.toLowerCase()));

      if (validNewNames.length > 0) {
        setCustomDiseases(prev => {
          const updated = [...validNewNames, ...prev];
          return updated;
        });
        setActiveDevTab('recent');
        alert(`Successfully added ${validNewNames.length} new diseases:\n${validNewNames.join(", ")}`);
      } else {
        alert("AI couldn't find unique diseases this time. Try again!");
      }
    } catch (e) {
      console.error("Auto add failed", e);
      alert("Failed to auto-add diseases.");
    } finally {
      setAutoAddLoading(false);
    }
  };

  // Add to database (Supports adding from Inspector or manual name)
  const handleAddDisease = (nameToAdd: string) => {
    if (!nameToAdd.trim()) return;
    
    // 1. Check if it was deleted previously. If so, restore it.
    if (deletedDiseases.includes(nameToAdd)) {
      setDeletedDiseases(prev => prev.filter(d => d !== nameToAdd));
      if (nameToAdd === devSearchTerm) {
        setDevSearchTerm('');
        setDevResultData(null);
      }
      return;
    }
    
    // 2. Check duplicates in active lists
    if (customDiseases.includes(nameToAdd) || DISEASE_LIST.includes(nameToAdd)) {
      return; // Already exists and is active
    }
    
    // 3. Add new custom disease
    setCustomDiseases(prev => [nameToAdd, ...prev]);
    setActiveDevTab('recent');
    
    // Reset dev inspector if that's where it came from
    if (nameToAdd === devSearchTerm) {
      setDevSearchTerm('');
      setDevResultData(null);
    }
  };

  // Remove from database (Handles both custom and static)
  const handleRemoveDisease = (nameToRemove: string) => {
    if (customDiseases.includes(nameToRemove)) {
      // It's a custom disease, permanent delete
      setCustomDiseases(prev => prev.filter(d => d !== nameToRemove));
    } else {
      // It's a static disease, soft delete (add to blacklist)
      setDeletedDiseases(prev => [...prev, nameToRemove]);
    }
  };

  const handleExportDatabase = () => {
    const dataStr = activeDevTab === 'recent' ? customDiseases.join('\n') : allDiseases.join('\n');
    const blob = new Blob([dataStr], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `medas_database_${activeDevTab}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleChatSend = async () => {
    if (!chatInput.trim() || !chatSessionRef.current) return;

    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsChatThinking(true);

    try {
      const result = await chatSessionRef.current.sendMessageStream({ message: userMsg });
      
      let fullResponse = "";
      setChatMessages(prev => [...prev, { role: 'model', text: "" }]);

      for await (const chunk of result) {
        const text = chunk.text;
        fullResponse += text;
        
        // Update last message with new chunk
        setChatMessages(prev => {
          const newHistory = [...prev];
          newHistory[newHistory.length - 1] = { role: 'model', text: fullResponse };
          return newHistory;
        });
      }
    } catch (e) {
      console.error("Chat Error", e);
      setChatMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting right now. Please try again." }]);
    } finally {
      setIsChatThinking(false);
    }
  };

  return (
    <div className={`min-h-screen p-4 sm:p-8 bg-[#e0e0e0] dark:bg-[#212121] transition-colors duration-300 font-sans ${isXrayMode ? 'invert' : ''}`}>
      {particles.map((p, i) => (
        <div 
          key={i} 
          className="fixed w-3 h-3 rounded-full pointer-events-none z-[100]"
          style={{
            left: p.x, 
            top: p.y, 
            backgroundColor: p.color
          }}
        />
      ))}

      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* HEADER */}
        <header className="flex flex-col items-center justify-center space-y-6 pt-4 animate-slide-up relative">
          {/* Top Left Easter Egg Hint / Icon */}
          <div className="absolute top-0 left-0">
             <div 
               className="relative group cursor-pointer"
               onMouseEnter={handleMouseEnterPlus}
               onMouseLeave={handleMouseLeavePlus}
               onClick={handlePlusClick}
             >
                <div 
                  className="w-12 h-12 rounded-full bg-[#e0e0e0] dark:bg-[#212121] shadow-[5px_5px_10px_rgb(163,177,198,0.6),-5px_-5px_10px_rgba(255,255,255,0.8)] dark:shadow-[5px_5px_10px_#151515,-5px_-5px_10px_#2d2d2d] flex items-center justify-center text-neu-text dark:text-neu-dark-text text-xl font-bold transition-all active:shadow-inner"
                  style={{color: uiConfig.accentColor}}
                >
                  +
                </div>
                
                {/* Hint Text - Shows only if showEasterEggHint is true */}
                {showEasterEggHint && (
                  <div className="absolute left-14 top-2 w-48 bg-gray-800 text-white text-xs p-2 rounded z-20 animate-fade-in">
                     Type "medas run" for a surprise
                  </div>
                )}
             </div>
          </div>

          <h1 
            onClick={handleLogoClick}
            style={{color: uiConfig.accentColor}}
            className="text-5xl font-bold text-neu-text dark:text-neu-dark-text tracking-normal neu-text-shadow cursor-pointer select-none active:scale-95 transition-transform font-sans"
          >
            {uiConfig.appTitle}
          </h1>

          {/* Search Bar */}
          <div className="w-full max-w-lg relative z-10">
            <NeuInput 
              placeholder={uiConfig.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {/* Disease Count Badge */}
            <div className="text-center mt-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
               Database: {allDiseases.length} conditions loaded
            </div>
          </div>
        </header>

        {/* Categories */}
        {!selectedDisease && (
          <div className="flex flex-wrap justify-center gap-4 animate-fade-in delay-100">
             <NeuButton 
               onClick={() => setSelectedCategory(null)}
               className={`${selectedCategory === null ? 'ring-2 ring-blue-300 dark:ring-blue-900' : ''}`}
             >
               All
             </NeuButton>
            {CATEGORIES.map(cat => (
              <NeuButton 
                key={cat} 
                onClick={() => handleCategoryClick(cat)}
                className={`${selectedCategory === cat ? 'ring-2 ring-blue-300 dark:ring-blue-900' : ''}`}
              >
                {cat}
              </NeuButton>
            ))}
          </div>
        )}

        {/* MAIN CONTENT AREA */}
        <main className="animate-slide-up delay-200">
          {selectedDisease ? (
            // DETAIL VIEW
            <div className="space-y-8">
              <NeuButton onClick={handleBack} className="mb-4">← Back to List</NeuButton>
              
              <NeuCard className="p-8 space-y-6">
                <div className="border-b border-gray-300 dark:border-gray-700 pb-4">
                  <h2 className="text-4xl font-bold text-gray-800 dark:text-gray-100">{selectedDisease}</h2>
                </div>

                {loading ? (
                   <div className="flex flex-col items-center justify-center py-12 space-y-4">
                     <div className="w-12 h-12 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                     <p className="text-gray-500 dark:text-gray-400 animate-pulse">Analyzing medical data...</p>
                   </div>
                ) : error ? (
                   <div className="text-red-500 text-center py-8">{error}</div>
                ) : diseaseData ? (
                  <div className="space-y-8 animate-fade-in">
                    
                    {/* Description */}
                    <div className="text-lg leading-relaxed text-gray-700 dark:text-gray-300">
                      {diseaseData.description}
                    </div>

                    {/* Symptoms Section (Integrated inside main card as requested) */}
                    <div>
                      <h3 className="text-xl font-bold text-blue-600 dark:text-blue-400 mb-4 uppercase tracking-wide">Symptoms</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {diseaseData.symptoms.map((sym, idx) => (
                          <div key={idx} className="flex items-start space-x-2">
                            <span className="text-blue-400">•</span>
                            <span className="text-gray-700 dark:text-gray-300">{sym}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Medicines */}
                      <NeuCard className="bg-gray-50 dark:bg-[#252525]">
                        <h3 className="text-xl font-bold text-green-600 dark:text-green-400 mb-4 uppercase tracking-wide">Medicines & Treatments</h3>
                        
                        {/* Disclaimer */}
                        <div className="bg-amber-100 dark:bg-amber-900/30 border-l-4 border-amber-500 p-3 mb-4 rounded-r text-sm text-amber-800 dark:text-amber-200">
                           <strong>Disclaimer:</strong> AI-generated suggestions. Consult a doctor before use.
                        </div>

                        <ul className="space-y-3">
                          {diseaseData.medicines.length > 0 ? (
                            diseaseData.medicines.map((med, idx) => (
                              <li key={idx}>
                                <a 
                                  href={`https://www.amazon.com/s?k=${encodeURIComponent(med)}&i=hpc`} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between p-3 rounded-xl bg-[#e0e0e0] dark:bg-[#212121] shadow-sm hover:shadow-md transition-shadow group"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <span className="font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{med}</span>
                                  <svg className="w-4 h-4 text-gray-400 group-hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                                </a>
                              </li>
                            ))
                          ) : (
                            <li className="text-gray-500 italic">No specific medicines listed.</li>
                          )}
                        </ul>
                      </NeuCard>

                      {/* Preventions */}
                      <NeuCard className="bg-gray-50 dark:bg-[#252525]">
                         <h3 className="text-xl font-bold text-purple-600 dark:text-purple-400 mb-4 uppercase tracking-wide">Prevention</h3>
                         <ul className="space-y-2">
                           {diseaseData.preventions.map((prev, idx) => (
                             <li key={idx} className="flex items-start space-x-2">
                               <span className="text-purple-400 mt-1">✓</span>
                               <span className="text-gray-700 dark:text-gray-300">{prev}</span>
                             </li>
                           ))}
                         </ul>
                      </NeuCard>
                    </div>

                  </div>
                ) : null}
              </NeuCard>
            </div>
          ) : (
            // LIST VIEW
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredDiseases.map((disease) => (
                <NeuCard 
                  key={disease} 
                  onClick={() => handleSelectDisease(disease)}
                  onMouseEnter={() => handlePrefetch(disease)}
                  className="flex flex-col h-full justify-between group hover:scale-[1.02] transition-transform"
                >
                  <div>
                    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {disease}
                    </h3>
                    <div className="w-12 h-1 bg-blue-400/30 rounded-full mb-3"></div>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                    {getInferredSymptoms(disease)}
                  </p>
                </NeuCard>
              ))}
              
              {filteredDiseases.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-500 dark:text-gray-400 text-lg">
                  No diseases found matching "{searchTerm}"
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* FLOATING CHATBOT (Only if enabled in UI Config) */}
      {uiConfig.enableChatbot && (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end space-y-4">
          
          {/* Chat Window */}
          {isChatOpen && (
            <div className="w-80 sm:w-96 h-[60vh] sm:h-[500px] bg-[#e0e0e0] dark:bg-[#212121] rounded-3xl shadow-[20px_20px_60px_#bebebe,-20px_-20px_60px_#ffffff] dark:shadow-[10px_10px_20px_#000000,-10px_-10px_20px_#333333] flex flex-col overflow-hidden animate-scale-in origin-bottom-right mb-2">
              {/* Header */}
              <div className="p-4 bg-[#e0e0e0] dark:bg-[#212121] border-b border-gray-300 dark:border-gray-700 flex justify-between items-center shadow-sm relative z-10">
                <div className="flex items-center space-x-2">
                   <span className="text-2xl">🤖</span>
                   <h3 className="font-bold text-gray-700 dark:text-gray-200">Medas+ Assistant</h3>
                </div>
                <button onClick={() => setIsChatOpen(false)} className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200">✕</button>
              </div>
              
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#e0e0e0] dark:bg-[#212121]">
                {chatMessages.map((msg, idx) => (
                  <NeuChatBubble key={idx} role={msg.role}>
                    {msg.text}
                  </NeuChatBubble>
                ))}
                {isChatThinking && (
                   <div className="text-xs text-gray-500 ml-4 animate-pulse">Thinking...</div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 bg-[#e0e0e0] dark:bg-[#212121] border-t border-gray-300 dark:border-gray-700">
                 <div className="flex space-x-2">
                   <NeuInput 
                     value={chatInput}
                     onChange={(e) => setChatInput(e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && handleChatSend()}
                     placeholder="Describe your symptoms..."
                     className="flex-1"
                   />
                   <NeuButton onClick={handleChatSend} className="px-3">
                     ➤
                   </NeuButton>
                 </div>
              </div>
            </div>
          )}

          {/* Floating Button */}
          <div className="flex flex-col items-center space-y-2">
             <button 
               onClick={() => setIsChatOpen(!isChatOpen)}
               style={{color: uiConfig.accentColor}}
               className="w-16 h-16 rounded-full bg-[#e0e0e0] dark:bg-[#212121] shadow-[8px_8px_16px_#bebebe,-8px_-8px_16px_#ffffff] dark:shadow-[8px_8px_16px_#151515,-8px_-8px_16px_#2d2d2d] flex items-center justify-center text-3xl hover:scale-105 active:scale-95 transition-all z-50 text-neu-text dark:text-neu-dark-text"
             >
               🤖
             </button>
             <span className="text-xs font-bold text-gray-500 dark:text-gray-400 bg-[#e0e0e0]/80 dark:bg-[#212121]/80 px-2 py-1 rounded-lg backdrop-blur-sm shadow-sm">
               {uiConfig.symptomCheckerLabel}
             </span>
          </div>
        </div>
      )}

      {/* DEV PAGE 1: AUTH MODAL (DB MANAGER) */}
      <NeuModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        title="Developer Access"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-300 text-sm">Enter authorized credentials to modify database.</p>
          <NeuInput 
            placeholder="Developer ID" 
            value={authId}
            onChange={e => setAuthId(e.target.value)}
          />
          <NeuInput 
            type="password"
            placeholder="Password" 
            value={authPass}
            onChange={e => setAuthPass(e.target.value)}
          />
          {authError && <p className="text-red-500 text-sm">{authError}</p>}
          <div className="flex justify-end pt-2">
            <NeuButton onClick={handleDevLogin}>Login</NeuButton>
          </div>
        </div>
      </NeuModal>

      {/* DEV PAGE 2: AUTH MODAL (UI EDITOR) */}
      <NeuModal 
        isOpen={isUiAuthOpen} 
        onClose={() => setIsUiAuthOpen(false)} 
        title="UI Editor Access"
      >
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-300 text-sm">Enter Authorized Credentials to modify UI.</p>
          <NeuInput 
            placeholder="Designer ID" 
            value={uiAuthId}
            onChange={e => setUiAuthId(e.target.value)}
          />
          <NeuInput 
            type="password"
            placeholder="Password" 
            value={uiAuthPass}
            onChange={e => setUiAuthPass(e.target.value)}
          />
          {uiAuthError && <p className="text-red-500 text-sm">{uiAuthError}</p>}
          <div className="flex justify-end pt-2">
            <NeuButton onClick={handleUiLogin}>Access Editor</NeuButton>
          </div>
        </div>
      </NeuModal>

      {/* DEV PAGE 1: DB DASHBOARD (Restored Sci-Fi Theme) */}
      {isDevModalOpen && (
        <div className="fixed inset-0 z-[100] bg-gray-900 text-white overflow-y-auto animate-fade-in font-mono">
           {/* Dashboard Header */}
           <div className="sticky top-0 z-10 bg-gray-800 border-b border-gray-700 p-4 flex justify-between items-center shadow-md">
             <div className="flex items-center space-x-4">
               <h2 className="text-2xl font-bold tracking-wider text-green-400">MEDAS+ <span className="text-xs text-gray-400">COMMAND CENTER</span></h2>
               <div className="hidden sm:flex space-x-4 text-xs">
                 <div className="flex items-center"><span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span> SYSTEM ONLINE</div>
                 <div className="flex items-center"><span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span> DB ACTIVE</div>
               </div>
             </div>
             
             <button 
               onClick={() => setIsDevModalOpen(false)}
               className="px-4 py-1 border border-red-500 text-red-500 hover:bg-red-500 hover:text-white rounded transition-colors text-sm uppercase tracking-widest"
             >
               Exit
             </button>
           </div>

           <div className="p-4 sm:p-8 max-w-full grid grid-cols-1 lg:grid-cols-12 gap-8">
             
             {/* LEFT COL: INSPECTOR (4 cols) */}
             <div className="lg:col-span-4 space-y-8">
                <div className="bg-gray-800 border border-gray-700 p-6 rounded shadow-lg relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 opacity-10">
                    <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" /><path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" /></svg>
                  </div>
                  <h3 className="text-lg font-bold text-cyan-400 mb-6 border-b border-gray-700 pb-2">
                    DATABASE INSPECTOR
                  </h3>
                  <div className="space-y-4 relative z-10">
                    <input 
                       className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-white focus:border-cyan-500 outline-none"
                       placeholder="Enter Disease Name..." 
                       value={devSearchTerm}
                       onChange={e => setDevSearchTerm(e.target.value)}
                    />
                    <button 
                      onClick={handleDevFetch}
                      disabled={devLoading}
                      className="w-full bg-cyan-900/50 border border-cyan-500 text-cyan-400 hover:bg-cyan-500 hover:text-black py-2 rounded transition-all uppercase text-sm font-bold tracking-wider"
                    >
                      {devLoading ? 'SCANNING...' : 'INITIATE SCAN'}
                    </button>
                  </div>
                </div>

                {/* Inspector Result Card */}
                {devResultData && (
                  <div className="bg-gray-800 border-l-4 border-green-500 p-6 rounded shadow-lg animate-slide-up">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="text-xl font-bold text-white">{devResultData.name}</h4>
                      <button 
                        onClick={() => handleAddDisease(devResultData.name)}
                        disabled={allDiseases.includes(devResultData.name)}
                        className="text-xs bg-green-600 hover:bg-green-500 disabled:bg-gray-600 text-white px-3 py-1 rounded transition-colors uppercase"
                      >
                         {allDiseases.includes(devResultData.name) ? 'EXISTING' : '+ ADD TO DB'}
                      </button>
                    </div>
                    <p className="text-sm text-gray-400 mb-4 font-sans">{devResultData.description}</p>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                       <div className="bg-gray-900 p-2 rounded text-green-400">
                         SYMPTOMS: {devResultData.symptoms.length}
                       </div>
                       <div className="bg-gray-900 p-2 rounded text-blue-400">
                         MEDS: {devResultData.medicines.length}
                       </div>
                    </div>
                  </div>
                )}
                
                {/* Auto Fill Action */}
                <div className="bg-gray-800 border border-purple-900 p-6 rounded shadow-lg">
                   <h3 className="text-lg font-bold text-purple-400 mb-4 border-b border-gray-700 pb-2">BATCH OPERATIONS</h3>
                   <button 
                      onClick={handleAutoAddDiseases}
                      disabled={autoAddLoading}
                      className="w-full bg-purple-900/30 border border-purple-500 text-purple-300 hover:bg-purple-600 hover:text-white py-3 rounded transition-all uppercase text-sm font-bold tracking-wider flex items-center justify-center"
                   >
                     {autoAddLoading ? (
                       <span className="animate-pulse">GENERATING DATA...</span>
                     ) : (
                       <span>{uiConfig.btnText_AutoFill}</span>
                     )}
                   </button>
                </div>
             </div>

             {/* RIGHT COL: DB MANAGER (8 cols) */}
             <div className="lg:col-span-8 flex flex-col h-[80vh]">
                <div className="bg-gray-800 border border-gray-700 flex-1 flex flex-col rounded overflow-hidden shadow-2xl">
                  {/* Toolbar */}
                  <div className="p-4 border-b border-gray-700 flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0 bg-gray-850">
                     <div className="flex space-x-1 bg-gray-900 p-1 rounded">
                        <button 
                          onClick={() => setActiveDevTab('all')}
                          className={`px-4 py-1 text-xs uppercase rounded transition-colors ${activeDevTab === 'all' ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                          All Records
                        </button>
                        <button 
                          onClick={() => setActiveDevTab('recent')}
                          className={`px-4 py-1 text-xs uppercase rounded transition-colors ${activeDevTab === 'recent' ? 'bg-purple-900 text-purple-100' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                          Recent
                        </button>
                     </div>
                     
                     <div className="flex space-x-2 w-full sm:w-auto items-center">
                       <input 
                         placeholder="FILTER_RECORDS..."
                         value={manageSearchTerm}
                         onChange={e => setManageSearchTerm(e.target.value)}
                         className="bg-gray-900 border border-gray-600 rounded px-3 py-1 text-sm text-white focus:border-cyan-500 outline-none w-full sm:w-64"
                       />
                       <button 
                         onClick={handleExportDatabase}
                         className="px-3 py-1 border border-gray-600 text-gray-300 hover:bg-gray-700 rounded text-xs uppercase whitespace-nowrap"
                       >
                         Export .TXT
                       </button>
                     </div>
                  </div>

                  {/* List */}
                  <div className="flex-1 overflow-y-auto p-4 bg-gray-900/50 custom-scrollbar">
                     {managedDiseasesList.length > 0 ? (
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                         {managedDiseasesList.map((disease, idx) => (
                           <div key={idx} className="group bg-gray-800 border border-gray-700 hover:border-cyan-500/50 p-3 rounded flex flex-col justify-between transition-all">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center space-x-3 overflow-hidden">
                                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${customDiseases.includes(disease) ? 'bg-purple-500 shadow-[0_0_8px_#a855f7]' : 'bg-cyan-500'}`}></div>
                                  <span className="font-semibold text-gray-200 truncate">{disease}</span>
                                </div>
                                <button 
                                  onClick={() => handleRemoveDisease(disease)}
                                  className="text-gray-600 hover:text-red-500 transition-colors px-2 font-bold"
                                  title="Delete Record"
                                >
                                  ×
                                </button>
                              </div>
                              {/* Inferred Symptoms (Requested to keep) */}
                              <div className="mt-2 text-xs text-gray-500 italic truncate pl-5 border-l border-gray-700 ml-1">
                                {getInferredSymptoms(disease)}
                              </div>
                           </div>
                         ))}
                       </div>
                     ) : (
                       <div className="h-full flex flex-col items-center justify-center text-gray-600">
                          <span className="text-4xl mb-4 opacity-50">⚡</span>
                          <p className="uppercase tracking-widest text-xs">NO_DATA_FOUND</p>
                       </div>
                     )}
                  </div>
                  
                  {/* Footer */}
                  <div className="p-2 border-t border-gray-700 bg-gray-800 text-xs text-gray-500 flex justify-between uppercase font-mono">
                     <span>TOTAL: {managedDiseasesList.length}</span>
                     <span>STATUS: OPTIMAL</span>
                  </div>
                </div>
             </div>

           </div>
        </div>
      )}

      {/* DEV PAGE 2: UI BLUEPRINT EDITOR (X-RAY SIDEBAR) */}
      {isUiEditorOpen && (
        <div className="fixed top-0 right-0 h-full w-full sm:w-[400px] bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-2xl z-[200] border-l border-slate-300 dark:border-slate-700 overflow-y-auto animate-slide-up">
           <div className="sticky top-0 z-10 bg-slate-100/95 dark:bg-slate-800/95 border-b border-slate-300 dark:border-slate-700 p-4 flex justify-between items-center shadow-sm">
             <div>
               <h2 className="text-lg font-bold text-blue-600">UI BLUEPRINT EDITOR</h2>
               <div className="text-xs text-slate-500 font-mono">DEV MODE 2 • X-RAY VIEW</div>
             </div>
             <button 
               onClick={() => setIsUiEditorOpen(false)}
               className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
             >
               ✕
             </button>
           </div>

           <div className="p-6 space-y-8">
             
             {/* View Controls */}
             <div className="space-y-3">
               <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider">Active View</h3>
               <div className="grid grid-cols-2 gap-2">
                 <button 
                   onClick={() => setIsDevModalOpen(false)}
                   className={`p-2 rounded text-sm font-bold border transition-all ${!isDevModalOpen ? 'bg-blue-100 border-blue-400 text-blue-700' : 'bg-slate-100 border-slate-200 text-slate-500'}`}
                 >
                   Home Page
                 </button>
                 <button 
                   onClick={() => setIsDevModalOpen(true)}
                   className={`p-2 rounded text-sm font-bold border transition-all ${isDevModalOpen ? 'bg-green-100 border-green-400 text-green-700' : 'bg-slate-100 border-slate-200 text-slate-500'}`}
                 >
                   Dev Dashboard
                 </button>
               </div>
             </div>

             {/* Styling */}
             <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider">Styling</h3>
                <div>
                   <label className="block text-xs font-semibold text-slate-500 mb-1">Accent Color</label>
                   <div className="flex items-center space-x-3">
                     <input 
                       type="color"
                       value={uiConfig.accentColor}
                       onChange={(e) => setUiConfig({...uiConfig, accentColor: e.target.value})}
                       className="h-10 w-20 rounded cursor-pointer border-0 p-0"
                     />
                     <span className="text-xs font-mono bg-slate-200 dark:bg-slate-800 px-2 py-1 rounded">{uiConfig.accentColor}</span>
                   </div>
                </div>
             </div>

             {/* Texts */}
             <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider">Labels & Text</h3>
                <div className="space-y-3">
                   <div>
                     <label className="block text-xs font-semibold text-slate-500 mb-1">App Title</label>
                     <input 
                       value={uiConfig.appTitle}
                       onChange={(e) => setUiConfig({...uiConfig, appTitle: e.target.value})}
                       className="w-full p-2 text-sm rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 focus:border-blue-500 outline-none"
                     />
                   </div>
                   <div>
                     <label className="block text-xs font-semibold text-slate-500 mb-1">Search Placeholder</label>
                     <input 
                       value={uiConfig.searchPlaceholder}
                       onChange={(e) => setUiConfig({...uiConfig, searchPlaceholder: e.target.value})}
                       className="w-full p-2 text-sm rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 focus:border-blue-500 outline-none"
                     />
                   </div>
                   <div>
                     <label className="block text-xs font-semibold text-slate-500 mb-1">Auto-Fill Button Text</label>
                     <input 
                       value={uiConfig.btnText_AutoFill}
                       onChange={(e) => setUiConfig({...uiConfig, btnText_AutoFill: e.target.value})}
                       className="w-full p-2 text-sm rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 focus:border-blue-500 outline-none"
                     />
                   </div>
                </div>
             </div>

             {/* Toggles */}
             <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider">Features</h3>
                <div className="space-y-2 text-sm">
                   <label className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded">
                      <span>Enable Chatbot</span>
                      <input type="checkbox" checked={uiConfig.enableChatbot} onChange={() => setUiConfig({...uiConfig, enableChatbot: !uiConfig.enableChatbot})} />
                   </label>
                   <label className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded">
                      <span>Enable Games</span>
                      <input type="checkbox" checked={uiConfig.enableGames} onChange={() => setUiConfig({...uiConfig, enableGames: !uiConfig.enableGames})} />
                   </label>
                   <label className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded">
                      <span>Enable Easter Eggs</span>
                      <input type="checkbox" checked={uiConfig.enableEasterEggs} onChange={() => setUiConfig({...uiConfig, enableEasterEggs: !uiConfig.enableEasterEggs})} />
                   </label>
                </div>
             </div>

           </div>
        </div>
      )}

      {/* EASTER EGG GAME MODAL */}
      <NeuModal
        isOpen={isGameOpen}
        onClose={() => setIsGameOpen(false)}
        title="MEDAS RUN"
      >
        <div className="flex flex-col items-center">
          <canvas 
            ref={canvasRef}
            width={600}
            height={200}
            className="bg-gray-900 rounded-lg w-full max-w-[600px] touch-none"
            onClick={(e) => {
              e.preventDefault();
              if (isGameOver) handleGameRestart();
              else handleJump();
            }}
          />
          <div className="flex justify-between w-full mt-4 px-2">
            <div className="text-gray-600 dark:text-gray-300">Score: <span className="font-bold text-blue-500">{gameScore}</span></div>
            <div className="text-gray-600 dark:text-gray-300">High Score: <span className="font-bold text-green-500">{gameHighScore}</span></div>
          </div>
          <p className="mt-4 text-sm text-gray-500">
             {isGameOver ? "GAME OVER! Tap/Space to Restart" : "Tap or Press Space to Jump over Viruses & Burgers!"}
          </p>
        </div>
      </NeuModal>

      {/* Version Footer */}
      <div className="text-center text-xs text-gray-400 mt-20 pb-4 opacity-50">
        {uiConfig.footerText}
      </div>

    </div>
  );
};

export default App;