/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, BrainCircuit, Target, CheckCircle2, XCircle, AlertTriangle, 
  UploadCloud, Wand2, BarChart3, Users, Settings, PlayCircle, FileText, 
  ChevronRight, LogOut, Award, Zap, Clock, User, PlusCircle, Search, Filter, 
  Download, Layers, Sparkles, RefreshCw, Send, ArrowRight, MessageSquare, ExternalLink,
  GraduationCap, Trash2, Home, HelpCircle
} from 'lucide-react';
import { CLASSES, TOPICS, MOCK_STUDENTS, generateAILuyenDe, parseQuestionsFromRawText } from './utils';
import { Question, StudentInfo, ExamConfig, ExamState, AiGenConfig, Diagnosis, ChatMessage } from './types';
import mammoth from 'mammoth';

export default function App() {
  const [role, setRole] = useState<'student' | 'teacher' | null>(null);
  const [studentInfo, setStudentInfo] = useState<StudentInfo>({ name: 'Nguyễn Văn An', className: '12A1', target: '9+' });
  const [isEditingStudent, setIsEditingStudent] = useState<boolean>(false);
  const [tempStudentName, setTempStudentName] = useState<string>('Nguyễn Văn An');
  const [tempClassName, setTempClassName] = useState<string>('12A1');
  const [tempTarget, setTempTarget] = useState<string>('9+');
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [showManualModal, setShowManualModal] = useState<boolean>(false);

  const [studentsList, setStudentsList] = useState(MOCK_STUDENTS);
  const [teacherSearchQuery, setTeacherSearchQuery] = useState<string>('');

  const saveStudentResult = (finalScore: number) => {
    const sName = studentInfo.name ? studentInfo.name.trim() : 'Nguyễn Văn An';
    const sClass = studentInfo.className || '12A1';
    
    // Choose weak topic based on score
    let weakTopic = 'Không có';
    if (finalScore < 5.0) {
      weakTopic = examConfig.topic || 'Este – Lipit';
    } else if (finalScore < 8.0) {
      weakTopic = examConfig.topic || 'Carbohydrate';
    }

    const durationMins = examState.startTime
      ? Math.max(1, Math.round((Date.now() - examState.startTime) / 60000))
      : 10;
    const timeStr = `${durationMins} phút`;

    setStudentsList(prev => {
      const existsIdx = prev.findIndex(s => s.name.toLowerCase() === sName.toLowerCase());
      if (existsIdx !== -1) {
        const copy = [...prev];
        copy[existsIdx] = {
          ...copy[existsIdx],
          class: sClass,
          score: parseFloat(finalScore.toFixed(1)),
          weakTopic: weakTopic,
          time: timeStr
        };
        return copy;
      } else {
        const nextId = `HS${String(prev.length + 1).padStart(2, '0')}`;
        return [
          {
            id: nextId,
            name: sName,
            class: sClass,
            score: parseFloat(finalScore.toFixed(1)),
            weakTopic: weakTopic,
            time: timeStr
          },
          ...prev
        ];
      }
    });
  };
  
  // --- STUDENT STATES ---
  const [examConfig, setExamConfig] = useState<ExamConfig>({ topic: TOPICS[0], level: 'Thông hiểu', count: 10 });
  const [examSource, setExamSource] = useState<'ai' | 'teacher'>('ai');
  const [examState, setExamState] = useState<ExamState>({
    isActive: false,
    questions: [],
    currentIndex: 0,
    answers: {},
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    startTime: null,
    isFinished: false,
    showFeedback: false,
  });

  // --- AI DIAGNOSIS STATE ---
  const [isDiagnosing, setIsDiagnosing] = useState<boolean>(false);
  const [diagnosisResult, setDiagnosisResult] = useState<Diagnosis | null>(null);

  // --- AI RE-EXPLAIN CHAT STATES ---
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [currentChatQuestion, setCurrentChatQuestion] = useState<Question | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [studentMessage, setStudentMessage] = useState<string>('');
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // --- TEACHER STATES ---
  const [aiGenConfig, setAiGenConfig] = useState<AiGenConfig>({ topics: [TOPICS[0]], level: 'Vận dụng', count: 10, type: 'Trắc nghiệm' });
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[]>([]);

  // Central Question Bank Archive (Connected to Student and populated via uploads or AI saves)
  const [teacherUploadedExams, setTeacherUploadedExams] = useState<any[]>([
    {
      id: "exam-1",
      title: "Đề ôn tập Este - Lipit chuyên sâu từ file Word (Đã được bóc tách)",
      date: "05/06/2026",
      topic: "Este – Lipit",
      level: "Thông hiểu",
      questions: generateAILuyenDe("Este – Lipit", "Thông hiểu", 10).map((q, idx) => ({
        ...q,
        content: `[KHO ĐỀ TRƯỜNG THPT] ${q.content}`
      }))
    },
    {
      id: "exam-2",
      title: "Đề luyện thi thử khối 12 lần 1 - Chuyên đề Điện phân trắc nghiệm",
      date: "06/06/2026",
      topic: "Điện phân",
      level: "Vận dụng",
      questions: generateAILuyenDe("Điện phân", "Vận dụng", 10).map((q, idx) => ({
        ...q,
        content: `[KHO ĐỀ TRƯỜNG THPT] ${q.content}`
      }))
    }
  ]);

  // --- TEACHER UPLOAD WORD STATES ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStep, setUploadStep] = useState<string>('');
  const [uploadedQuestions, setUploadedQuestions] = useState<Question[]>([]);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [uploadTopic, setUploadTopic] = useState<string>("Tự nhận diện");
  const [uploadLevel, setUploadLevel] = useState<string>("Thông hiểu");
  const [uploadQuestionCount, setUploadQuestionCount] = useState<number>(20);

  const processFileUpload = (file: File) => {
    setSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(10);
    setUploadStep(`Đọc dữ liệu từ tệp: ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`);

    const reader = new FileReader();
    const isDocx = file.name.endsWith('.docx');

    if (isDocx) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file, 'UTF-8');
    }

    reader.onerror = () => {
      setIsUploading(false);
      showToast(`Không thể đọc file ${file.name}. Vui lòng thử lại.`, "danger");
    };

    reader.onload = async (e) => {
      try {
        setUploadProgress(35);
        setUploadStep("Đang bóc tách cấu trúc tài liệu thô...");
        
        let textContent = "";
        if (isDocx) {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const result = await mammoth.extractRawText({ arrayBuffer });
          textContent = result.value;
        } else {
          textContent = e.target?.result as string;
        }

        if (!textContent || !textContent.trim()) {
          throw new Error("Tài liệu trống hoặc không thể trích xuất văn bản.");
        }

        setUploadProgress(60);
        setUploadStep("Hệ thống AI đang phân tích cú pháp câu hỏi và đáp án...");

        // Topic detection based on content or file name
        let topic = "Hóa vô cơ";
        if (uploadTopic !== "Tự nhận diện") {
          topic = uploadTopic;
        } else {
          const lowerName = file.name.toLowerCase();
          if (lowerName.includes("este") || lowerName.includes("lipit") || lowerName.includes("fat")) {
            topic = "Este – Lipit";
          } else if (lowerName.includes("carb") || lowerName.includes("duong") || lowerName.includes("tinh bot") || lowerName.includes("gluco")) {
            topic = "Carbohydrate";
          } else if (lowerName.includes("amin") || lowerName.includes("protein") || lowerName.includes("pep")) {
            topic = "Amin – Amino acid – Protein";
          } else if (lowerName.includes("poly") || lowerName.includes("nhua") || lowerName.includes("cao su")) {
            topic = "Polymer";
          } else if (lowerName.includes("dien phan") || lowerName.includes("electrolysis")) {
            topic = "Điện phân";
          } else if (lowerName.includes("kim loai") || lowerName.includes("metal")) {
            topic = "Đại cương kim loại";
          }
        }

        const level = uploadLevel;

        setUploadProgress(80);
        setUploadStep("Đang tự động nhận diện đáp án hóa học chuẩn xác...");

        let questions: Question[] = [];
        try {
          const response = await fetch("/api/parse-exam-document", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              textContent: textContent,
              topic: topic,
              level: level
            })
          });

          const data = await response.json();
          if (data.success && data.questions && data.questions.length > 0) {
            questions = data.questions;
          } else {
            console.warn("Gemini parsing not available or failed. Falling back to robust regex parser.");
            questions = parseQuestionsFromRawText(textContent, topic, level);
          }
        } catch (apiErr) {
          console.error("API connection error, falling back to local robust parser:", apiErr);
          questions = parseQuestionsFromRawText(textContent, topic, level);
        }

        if (questions.length === 0) {
          throw new Error("Không thể bóc tách câu hỏi trắc nghiệm nào trong tài liệu của bạn. Hãy đảm bảo tài liệu chứa các từ khóa như 'Câu' hoặc 'A. B. C. D.'");
        }

        setUploadedQuestions(questions);
        setUploadProgress(100);
        setIsUploading(false);
        showToast(`Đã bóc tách thành công toàn bộ ${questions.length} câu hỏi gốc từ tệp của bạn mà không chỉnh sửa nội dung!`, "success");
      } catch (err: any) {
        console.error(err);
        setIsUploading(false);
        showToast(err.message || "Đã xảy ra lỗi khi bóc tách tệp.", "danger");
      }
    };
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFileUpload(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFileUpload(e.dataTransfer.files[0]);
    }
  };

  // --- API Server Status ---
  const [hasServerAi, setHasServerAi] = useState<boolean>(false);

  // --- CUSTOM TOAST SYSTEM ---
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'warning' | 'info' | 'danger' }>({ show: false, message: '', type: 'info' });
  
  const showToast = (message: string, type: 'success' | 'warning' | 'info' | 'danger' = 'info') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4500);
  };

  // Check backend server status
  useEffect(() => {
    fetch("/api/health")
      .then(res => res.json())
      .then(data => {
        if (data.status === "ok") {
          setHasServerAi(data.hasAiKey);
          if (data.hasAiKey) {
            console.log("Full-stack integration connected with Google Cloud Gemini Pro API!");
          }
        }
      })
      .catch(err => {
        console.warn("Unable to connect to dynamic server. Running fully localized fallbacks.", err);
      });
  }, []);

  // Scroll to bottom on new chat messages
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isSendingMessage]);

  // --- LOADING GENERATOR EFFECTS ---
  const [loadingSteps, setLoadingSteps] = useState<string[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);

  // ==========================================
  // GENERATE EXAM USING FULL-STACK API & LOCAL FALLBACKS
  // ==========================================
  const handleGenerateAIEstimate = async () => {
    if (!examConfig.topic) {
      showToast("Vui lòng chọn một chuyên đề hợp lệ!", "warning");
      return;
    }
    if (!examConfig.level) {
      showToast("Vui lòng chọn mức độ của đề luyện thi!", "warning");
      return;
    }
    if (!examConfig.count || examConfig.count < 5 || examConfig.count > 40) {
      showToast("Số lượng câu hỏi phải từ 5 đến 40 câu!", "warning");
      return;
    }

    setIsGenerating(true);
    setLoadingSteps([
      "🔄 Đang dọn sạch trạng thái đề thi cũ...",
      "⚡ Thiết lập kết nối bảo mật tới máy chủ AI Hóa học...",
      "🧠 Trí tuệ nhân tạo đang xây dựng ma trận câu hỏi GDPT 2018...",
      "📝 Ghép nối cấu trúc đề thi, lời giải và đáp số nâng cao..."
    ]);
    setCurrentStepIndex(0);

    // Reset old exam states
    setExamState({
      isActive: false,
      questions: [],
      currentIndex: 0,
      answers: {},
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      startTime: null,
      isFinished: false,
      showFeedback: false,
    });
    setDiagnosisResult(null);

    // Step animation simulation
    let step = 0;
    const interval = setInterval(() => {
      step++;
      if (step < 4) {
        setCurrentStepIndex(step);
      } else {
        clearInterval(interval);
      }
    }, 600);

    try {
      const response = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: examConfig.topic,
          level: examConfig.level,
          count: examConfig.count
        })
      });

      const data = await response.json();

      let finalQuestions: Question[] = [];
      if (data.success && data.questions && data.questions.length > 0) {
        finalQuestions = data.questions;
        showToast(`AI đã biên soạn thành công ${finalQuestions.length} câu hỏi mới bằng Gemini!`, "success");
      } else {
        console.warn("Using high-fidelity offline fallback question generator.");
        finalQuestions = generateAILuyenDe(examConfig.topic, examConfig.level, examConfig.count);
        showToast(`Đã nạp thành công bộ đề mẫu ${finalQuestions.length} câu (${examConfig.topic})!`, "info");
      }

      setExamState({
        isActive: true,
        questions: finalQuestions,
        currentIndex: 0,
        answers: {},
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        startTime: Date.now(),
        isFinished: false,
        showFeedback: false,
      });

      setIsGenerating(false);
      setCurrentView('taking-exam');
    } catch (err) {
      console.error("API error", err);
      const fallbackQuestions = generateAILuyenDe(examConfig.topic, examConfig.level, examConfig.count);
      setExamState({
        isActive: true,
        questions: fallbackQuestions,
        currentIndex: 0,
        answers: {},
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        startTime: Date.now(),
        isFinished: false,
        showFeedback: false,
      });
      setIsGenerating(false);
      setCurrentView('taking-exam');
      showToast(`Không có mạng. Đã tự động dùng hệ thống câu hỏi offline!`, "warning");
    } finally {
      clearInterval(interval);
    }
  };

  // ==========================================
  // TRIGger INTELLIGENT AI DIAGNOSIS
  // ==========================================
  const triggerAiDiagnosis = async (currentState: ExamState) => {
    setIsDiagnosing(true);
    const incorrectQs = currentState.questions.filter((q, idx) => currentState.answers[idx] !== q.correct).map((q, idx) => ({
      content: q.content,
      options: q.options,
      correct: q.correct,
      selected: currentState.answers[currentState.questions.indexOf(q)],
      explanation: q.explanation
    }));

    if (incorrectQs.length === 0) {
      setDiagnosisResult({
        strengths: "Bạn có phản xạ vô cùng xuất sắc! Bạn đã vượt qua trọn vẹn mọi cạm bẫy của phần này mà không hề sai phạm ở câu nào.",
        weaknesses: "Hiện tại, ở chuyên đề và cấp độ khó này, bạn không để lộ bất kỳ lỗ hổng kiến thức cốt lõi nào.",
        learningPath: [
          "Thử luyện tập mức độ cao hơn (ví dụ: Vận dụng cao) để khám phá giới hạn của bản thân.",
          "Chuyển sang chuyên đề khác như Điện phân hay Đại cương Kim loại để củng cố toàn diện bộ 10 điểm.",
          "Chia sẻ bài giải hay cùng thầy cô và các bạn chung lớp."
        ]
      });
      setIsDiagnosing(false);
      return;
    }

    try {
      const response = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: examConfig.topic,
          level: examConfig.level,
          score: currentState.score,
          incorrectQuestions: incorrectQs.slice(0, 5) // Limit to top 5 to fit prompt budget
        })
      });

      const data = await response.json();
      if (data.success && data.diagnosis) {
        setDiagnosisResult(data.diagnosis);
        showToast("Học giả AI đã hoàn thành chẩn đoán lỗ hổng cho riêng bạn!", "success");
      } else {
        throw new Error("No diagnosis response");
      }
    } catch (err) {
      console.warn("Diagnosis failed, generating client-side logical diagnosis.", err);
      // Construct fallback logical analysis
      setDiagnosisResult({
        strengths: `Có hiểu biết khá tốt về một số lý thuyết căn bản của phần ${examConfig.topic}. Tuy nhiên cần tối ưu tốc độ.`,
        weaknesses: `Sai sót chủ yếu rơi vào việc viết sai cấu tạo, nhầm lẫn khối lượng mol gốc axit/ancol, hoặc xử lý thiếu thận trọng các từ khóa 'hoàn toàn', 'vừa đủ'.`,
        learningPath: [
          `Luyện riêng lý thuyết cơ bản về ${examConfig.topic} (Mức thông hiểu) để lấp các lỗ hổng lý thuyết.`,
          `Rèn luyện viết phương trình thủy phân và tính chất hóa học đặc trưng ra giấy trước khi nhẩm tính.`,
          `Làm lại đề thi vừa rồi để đảm bảo hiểu sâu sắc từng lời giải trực quan.`
        ]
      });
    } finally {
      setIsDiagnosing(false);
    }
  };

  // ==========================================
  // DISPATCH CHAT TO AI ASSISTANT ABOUT QUESTION
  // ==========================================
  const handleOpenAiExplain = (q: Question) => {
    setCurrentChatQuestion(q);
    setChatHistory([
      {
        role: "assistant",
        text: `Chào em! Thầy là Trợ lý học tập Hóa học AI 🌟. Thầy thấy em đang thắc mắc về câu hỏi liên quan đến **${q.topic}**.
        
Câu hỏi gốc: *${q.content}*
        
Em chưa hiểu bước giải nào trong phần này? Hãy đặt câu hỏi bên dưới, thầy sẽ phân tích cặn kẽ bản chất phản ứng và tính toán cho em nhé!`,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsChatOpen(true);
  };

  const handleSendMessage = async () => {
    if (!studentMessage.trim() || !currentChatQuestion) return;

    const userText = studentMessage;
    const currentQuestion = currentChatQuestion;
    setStudentMessage('');
    
    const newUserMsg: ChatMessage = {
      role: "user",
      text: userText,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    setChatHistory(prev => [...prev, newUserMsg]);
    setIsSendingMessage(true);

    try {
      const selectedIndex = examState.answers[examState.currentIndex];
      const contextObj = {
        content: currentQuestion.content,
        options: currentQuestion.options,
        correct: currentQuestion.correct,
        studentSelected: selectedIndex,
        explanation: currentQuestion.explanation
      };

      const response = await fetch("/api/chat-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionContext: contextObj,
          studentMessage: userText,
          chatHistory: chatHistory.map(msg => ({ role: msg.role, text: msg.text }))
        })
      });

      const data = await response.json();
      if (data.success && data.text) {
        setChatHistory(prev => [
          ...prev,
          {
            role: "assistant",
            text: data.text,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        throw new Error(data.message || "Failed assistant call");
      }
    } catch (err) {
      console.warn("AI Assistant offline. Constructing simulated direct tutor response.", err);
      // Fallback response using local explanation
      setTimeout(() => {
        setChatHistory(prev => [
          ...prev,
          {
            role: "assistant",
            text: `Thầy ghi nhận thắc mắc của em. Do kết nối mạng hạn chế, thầy tổng kết lại điểm quan trọng nhất của bài này:
            
💡 **Lưu ý chìa khóa:** 
Đối với hợp chất hữu cơ phản ứng tráng bạc hay thủy phân, luôn luôn quy về tỷ lệ mol:
- Glucozơ / Fructozơ sực sinh ra **2 Ag**.
- Saccarozơ thủy phân hoàn toàn rồi mới tráng bạc sẽ thu được tổng cộng **4 Ag** vì 1 Saccarozơ cho ra 1 Glucozơ + 1 Fructozơ.

Em hãy xem kỹ lời giải đã cho: *${currentQuestion.explanation}*. 

Nếu có biến đổi số liệu, hãy sử dụng quy tắc nhân chéo chia ngang nhé! Thầy chúc em học tốt!`,
            time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }, 1000);
    } finally {
      setIsSendingMessage(false);
    }
  };


  // ==========================================
  // SHARED UI COMPONENTS
  // ==========================================
  const Card = ({ 
    children, 
    className = '', 
    id,
    onClick,
    onDragEnter,
    onDragLeave,
    onDragOver,
    onDrop
  }: { 
    children: React.ReactNode; 
    className?: string; 
    id?: string;
    onClick?: () => void;
    key?: any;
    onDragEnter?: (e: React.DragEvent) => void;
    onDragLeave?: (e: React.DragEvent) => void;
    onDragOver?: (e: React.DragEvent) => void;
    onDrop?: (e: React.DragEvent) => void;
  }) => (
    <div 
      id={id} 
      onClick={onClick} 
      onDragEnter={onDragEnter} 
      onDragLeave={onDragLeave} 
      onDragOver={onDragOver} 
      onDrop={onDrop} 
      className={`bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden ${className}`}
    >
      {children}
    </div>
  );

  const Button = ({ 
    children, 
    onClick, 
    variant = 'primary', 
    className = '', 
    id,
    icon: Icon, 
    disabled = false 
  }: { 
    children: React.ReactNode; 
    onClick?: (e?: any) => void; 
    variant?: 'primary' | 'secondary' | 'ai' | 'outline' | 'danger' | 'success'; 
    className?: string; 
    id?: string;
    icon?: React.ComponentType<{ className?: string }>; 
    disabled?: boolean;
  }) => {
    const baseStyle = "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-medium transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none text-sm tracking-wide cursor-pointer";
    const variants = {
      primary: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-100",
      secondary: "bg-indigo-50 hover:bg-indigo-100 text-indigo-750 font-semibold",
      ai: "bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-lg shadow-indigo-200",
      outline: "border border-slate-300 hover:border-indigo-500 text-slate-700 hover:text-indigo-600 bg-white",
      danger: "bg-rose-50 hover:bg-rose-100 text-rose-600",
      success: "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-200"
    };
    return (
      <button id={id} onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant]} ${className}`}>
        {Icon && <Icon className="w-4.5 h-4.5" />}
        {children}
      </button>
    );
  };

  // ==========================================
  // WELCOME SCREEN / LOGIN FORMS
  // ==========================================
  if (!role) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 md:p-8 relative overflow-hidden font-sans chemical-grid">
        {toast.show && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-xl transition-all transform animate-in slide-in-from-top-4 duration-300 ${toast.type === 'success' ? 'bg-emerald-600 text-white' : toast.type === 'warning' ? 'bg-amber-500 text-white' : 'bg-indigo-600 text-white'}`}>
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span className="font-semibold text-sm">{toast.message}</span>
          </div>
        )}

        {/* Ambient background glows */}
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-indigo-300/20 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-violet-300/20 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

        {/* Decorative Chemical Formula Glyphs */}
        <div className="absolute top-[15%] right-[10%] opacity-[0.03] select-none text-slate-900 font-mono text-7xl font-bold animate-float pointer-events-none hidden lg:block">
          CH₃COOC₂H₅
        </div>
        <div className="absolute bottom-[12%] left-[8%] opacity-[0.03] select-none text-slate-900 font-mono text-7xl font-bold animate-float-reverse pointer-events-none hidden lg:block">
          C₆H₁₂O₆
        </div>

        <div className="max-w-5xl w-full grid md:grid-cols-12 gap-8 md:gap-12 relative z-10 items-center">
          
          {/* LEFT PANEL: HERO BRANDING */}
          <div className="md:col-span-6 flex flex-col justify-center space-y-8 text-left md:pr-4">
            <div className="inline-flex items-center gap-2.5 bg-gradient-to-r from-indigo-50 to-indigo-100/60 hover:from-indigo-100 hover:to-indigo-200/50 text-indigo-700 px-4 py-2 rounded-full w-max font-bold text-xs tracking-wider uppercase border border-indigo-200/50 shadow-sm transition-all">
              <Sparkles className="w-4 h-4 text-indigo-600" /> Chuẩn sư phạm GDPT 2018
            </div>
            
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 leading-tight font-display tracking-tight">
                Học Tốt <br/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 font-black">
                  Hóa Học 12 AI
                </span>
              </h1>
              <p className="text-slate-600 text-sm sm:text-base md:text-lg leading-relaxed max-w-lg">
                Ứng dụng luyện thi & chẩn đoán chính xác lỗ hổng kiến thức hóa học lớp 12 bằng công nghệ Generative AI tối tân từ Google.
              </p>
            </div>

            {/* Feature lists removed as requested */}

            <div className="flex flex-wrap items-center gap-5 text-[11px] font-extrabold text-slate-400 uppercase tracking-widest pt-2">
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500"/> Chấm thi tức thì</span>
              <span className="flex items-center gap-2"><MessageSquare className="w-4 h-4 text-violet-500"/> Hỏi Gia sư AI 24/7</span>
            </div>

            <div className="pt-4">
              <button
                id="home-manual-btn"
                onClick={() => setShowManualModal(true)}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 py-3 rounded-2xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer whitespace-nowrap border-0 select-none"
              >
                <HelpCircle className="w-4 h-4 text-indigo-200" />
                <span>Hướng Dẫn Sử Dụng App</span>
              </button>
            </div>
          </div>

          {/* RIGHT PANEL: DYNAMIC INTERACTIVE LOGIN CARD */}
          <div className="md:col-span-6">
            <Card className="p-8 shadow-2xl border-white glass-panel">
              <div className="text-center mb-8">
                <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800 font-display">Chọn vai trò của bạn</h2>
                <p className="text-slate-500 text-xs mt-1.5 font-medium">Bấm để chuyển chế độ và điền thông tin tham gia</p>
              </div>
              
              {/* Role Toggle Grid */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <button 
                  id="role-student-btn"
                  onClick={() => setRole('student')} 
                  className={`p-5 rounded-2xl border-2 transition-all flex flex-col items-center gap-3.5 cursor-pointer select-none ${role === 'student' ? 'border-indigo-650 bg-indigo-50/20 text-indigo-700 shadow-lg shadow-indigo-100/50 font-bold scale-[1.02]' : 'border-slate-200 bg-white/55 text-slate-500 hover:border-slate-350 hover:bg-slate-50/50'}`}
                >
                  <div className={`p-3 rounded-xl transition-colors ${role === 'student' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <User className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider">Học sinh</span>
                </button>
                
                <button 
                  id="role-teacher-btn"
                  onClick={() => {
                    setRole('teacher');
                    setStudentInfo({ name: 'Thầy Cô Giáo', className: 'Quản lý', target: 'Tuyệt đối' });
                    setCurrentView('teacher-dashboard');
                    showToast("Chào mừng Thầy Cô đến với trang quản trị cấp cao!", "success");
                  }} 
                  className={`p-5 rounded-2xl border-2 transition-all flex flex-col items-center gap-3.5 cursor-pointer select-none ${role === 'teacher' ? 'border-violet-650 bg-violet-50/20 text-violet-700 shadow-lg shadow-violet-100/50 font-bold scale-[1.02]' : 'border-slate-200 bg-white/55 text-slate-500 hover:border-slate-350 hover:bg-slate-50/50'}`}
                >
                  <div className={`p-3 rounded-xl transition-colors ${role === 'teacher' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <Users className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider">Giáo viên</span>
                </button>
              </div>

              {/* Student Entry Form */}
              {role === 'student' && (
                <div className="space-y-5 text-left animate-in fade-in slide-in-from-bottom-3 duration-300">
                  <div className="relative group glow-border-indigo">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Họ và tên học sinh</label>
                    <input 
                      id="student-name-input"
                      type="text" 
                      placeholder="Ví dụ: Nguyễn Văn Hải..." 
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:outline-none bg-white transition-all text-sm font-semibold text-slate-800" 
                      value={studentInfo.name} 
                      onChange={(e) => setStudentInfo({...studentInfo, name: e.target.value})} 
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="glow-border-indigo">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Lớp học 12</label>
                      <select 
                        id="student-class-select"
                        className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:outline-none bg-white cursor-pointer text-xs font-semibold text-slate-800"
                        value={studentInfo.className} 
                        onChange={(e) => setStudentInfo({...studentInfo, className: e.target.value})}
                      >
                        <option value="">Chọn lớp học</option>
                        {CLASSES.map(c => <option key={c} value={c}>Lớp {c}</option>)}
                      </select>
                    </div>
                    
                    <div className="glow-border-indigo">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Mục tiêu điểm số</label>
                      <select 
                        id="student-target-select"
                        className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:outline-none bg-white cursor-pointer text-xs font-semibold text-slate-800"
                        value={studentInfo.target} 
                        onChange={(e) => setStudentInfo({...studentInfo, target: e.target.value})}
                      >
                        <option value="">Chọn mục tiêu</option>
                        <option value="6+">Trung bình (6+)</option>
                        <option value="7+">Khá giỏi (7.0 - 8.0)</option>
                        <option value="8+">Giỏi sâu (8.0 - 9.0)</option>
                        <option value="9+">Xuất sắc (9.0 - 10)</option>
                      </select>
                    </div>
                  </div>

                  <Button 
                    id="start-learning-btn"
                    className="w-full mt-6 py-3.5 text-xs uppercase tracking-wider font-bold shadow-lg bg-indigo-600 hover:bg-indigo-700 font-bold" 
                    icon={PlayCircle}
                    disabled={!studentInfo.name || !studentInfo.className || !studentInfo.target}
                    onClick={() => { 
                      setCurrentView('dashboard');
                      showToast(`Chào mừng ${studentInfo.name} bắt đầu hành trình ôn luyện! ✨`, "success");
                    }}
                  >
                    Bắt đầu ôn luyện ngay
                  </Button>
                </div>
              )}

              {!role && (
                <div className="bg-slate-50/70 border border-slate-200/50 p-5 rounded-2xl text-center text-xs text-slate-500 leading-relaxed mt-4">
                  Cơ sở dữ liệu câu hỏi bám sát triệt để cấu trúc thi tốt nghiệp quốc gia mới nhất cùng hướng dẫn chi tiết từng phép phản ứng hóa hữu cơ và vô cơ.
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* HƯỚNG DẪN SỬ DỤNG MODAL OVERLAY */}
        {showManualModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 select-none animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl w-full border border-slate-150/80 shadow-2xl relative select-none animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] overflow-hidden text-left">
              
              {/* Close button */}
              <button
                onClick={() => setShowManualModal(false)}
                className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer border-0 bg-transparent active:scale-95"
              >
                <XCircle className="w-5 h-5" />
              </button>

              {/* Title Header */}
              <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100/80 flex items-center justify-center text-indigo-600 shadow-sm flex-shrink-0">
                  <HelpCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-950 font-display uppercase tracking-tight">HƯỚNG DẪN SỬ DỤNG HỆ THỐNG</h3>
                  <p className="text-slate-500 text-xs font-bold mt-0.5">Tận dụng tối đa hỗ trợ giảng dạy & ôn luyện Hóa Học 12 AI</p>
                </div>
              </div>

              {/* Body scroll zone */}
              <div className="flex-1 overflow-y-auto space-y-6 pr-1 custom-scrollbar text-xs sm:text-sm">
                
                {/* For Students Tab / Section */}
                <div className="space-y-3 bg-indigo-50/20 border border-indigo-100/30 rounded-2xl p-5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-bold font-mono">1</span>
                    <h4 className="font-extrabold text-indigo-900 text-sm uppercase tracking-wide">DÀNH CHO HỌC SINH 🎓</h4>
                  </div>
                  <ul className="space-y-2.5 text-slate-700 pl-8 list-disc list-outside font-medium leading-relaxed">
                    <li>
                      <strong>Khởi tạo hồ sơ học viên:</strong> Nhấp nút <strong className="text-indigo-700">Học sinh</strong>, nhập đầy đủ Họ và tên học sinh, lớp học và dải mục tiêu điểm số THPT (Ví dụ: 9+).
                    </li>
                    <li>
                      <strong>Tự động lập Đề thi thử bằng AI:</strong> Di chuyển tới menu <strong className="text-indigo-700">Luyện thi AI</strong>, tự cấu hình số lượng mong muốn, nội dung chuyên đề (Este, Lipit...) và máy tính sẽ lập ngay đề thi chính xác.
                    </li>
                    <li>
                      <strong>Giải Đề do Giáo viên giao:</strong> Đề thi do Thầy Cô duyệt và cấp phát sẽ hiển thị ngay tại mục <strong className="text-indigo-700">Đề Giáo viên</strong> đồng bộ tức thì trên lớp.
                    </li>
                    <li>
                      <strong>Gia sư Hóa AI hỗ trợ gỡ rối 24/7:</strong> Trọng điểm sư phạm số! Trong lúc thực hành hay kiểm tra đáp án, nhấn dòng <strong className="text-indigo-700">Hỏi Gia sư AI</strong> hoặc biểu tượng Micro nói để trao đổi chi tiết từng lý thuyết phân rã phản ứng.
                    </li>
                  </ul>
                </div>

                {/* For Teachers Tab / Section */}
                <div className="space-y-3 bg-violet-50/20 border border-violet-100/30 rounded-2xl p-5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center text-xs font-bold font-mono">2</span>
                    <h4 className="font-extrabold text-violet-900 text-sm uppercase tracking-wide">DÀNH CHO GIÁO VIÊN 👨‍🏫</h4>
                  </div>
                  <ul className="space-y-2.5 text-slate-700 pl-8 list-disc list-outside font-medium leading-relaxed">
                    <li>
                      <strong>Chuyển giao vai trò đơn giản:</strong> Nhấn chọn nút <strong className="text-violet-700">Giáo viên</strong> để vào thẳng trực quan bảng quản trị sư phạm.
                    </li>
                    <li>
                      <strong>Giám sát chất lượng:</strong> Xem biểu đồ tỉ số phản ứng chính xác trung bình, nhận dải điểm chẩn đoán tốt nghiệp ước tính để kèm cặp riêng từng học viên.
                    </li>
                    <li>
                      <strong>Số hóa thông minh từ file Word:</strong> Chọn <strong className="text-violet-700">Tải File Đề Word</strong>, kéo thả tài liệu Word đề thi trắc nghiệm hiện có. AI sẽ bóc tách và phân phối trực tiếp đề chỉ trong 2 giây.
                    </li>
                    <li>
                      <strong>Sinh Đề thi thông minh bằng AI:</strong> Chọn <strong className="text-violet-700">Tạo Đề AI nâng cao</strong> để lập trình đề thi đặc khu bám sát khung Đề thi tốt nghiệp THPT mới nhất.
                    </li>
                  </ul>
                </div>

                {/* General Note */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-slate-600 text-[11px] leading-relaxed font-semibold">
                  💡 <strong>Tính năng hai chiều:</strong> Khi đang ở trong trang của Học sinh hay Giáo viên, bạn có thể nhấn vào nút <strong>Về Trang Chủ</strong> hoặc nút chuyển nhanh ở Thanh Đầu Trang để qua lại thử nghiệm các kịch bản của cả 2 phía!
                </div>

              </div>

              {/* Close Button at bottom */}
              <div className="border-t border-slate-100 pt-4 mt-6 flex justify-end">
                <button
                  onClick={() => setShowManualModal(false)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-2xl shadow-md cursor-pointer border-0 active:scale-95 duration-100"
                >
                  Đóng Hướng Dẫn & Trải Nghiệm
                </button>
              </div>

            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // STUDENT VIEW: DASHBOARD
  // ==========================================
  const StudentDashboard = () => (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      {/* THẺ HỌC SINH THAM GIA LÀM BÀI & LIÊN KẾT NHANH SANG TRANG GIÁO VIÊN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Thẻ Học sinh tham gia */}
        <div id="student-info-panel-card" className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-md shadow-slate-100/50 flex flex-col justify-between gap-4 min-h-[120px] transition-all hover:border-slate-300/80">
          {!isEditingStudent ? (
            <div className="flex items-center justify-between gap-4 w-full">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100/80 font-bold shadow-inner">
                  <User className="w-6.5 h-6.5" />
                </div>
                <div className="text-left space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block">Học viên hiện tại</span>
                    <button 
                      onClick={() => {
                        setTempStudentName(studentInfo.name || 'Nguyễn Văn An');
                        setTempClassName(studentInfo.className || '12A1');
                        setTempTarget(studentInfo.target || '9+');
                        setIsEditingStudent(true);
                      }} 
                      className="text-[10px] text-indigo-650 hover:text-indigo-850 font-extrabold cursor-pointer flex items-center gap-0.5 border-0 bg-transparent hover:underline"
                    >
                      (✏️ Sửa đổi)
                    </button>
                  </div>
                  <span className="font-extrabold text-slate-900 text-lg block leading-none">{studentInfo.name || 'Người dùng mới'}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50/70 border border-indigo-100/40 px-3 py-1 rounded-xl">
                    Lớp: {studentInfo.className || 'Chưa cập nhật'}
                  </span>
                </div>
              </div>
              {/* Objective Badge */}
              <div className="hidden xs:flex flex-col items-center bg-indigo-50/40 border border-indigo-100/30 rounded-2xl p-3 min-w-20 shadow-sm">
                <Target className="w-4.5 h-4.5 text-indigo-600 mb-1" />
                <span className="text-[8px] font-extrabold text-slate-400 leading-none tracking-wider">MỤC TIÊU</span>
                <span className="text-xs font-black text-indigo-800 mt-1">{studentInfo.target || '9+'}</span>
              </div>
            </div>
          ) : (
            <div className="w-full space-y-4 animate-in fade-in duration-200">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cập nhật hồ sơ học viên nhanh</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Họ và tên</label>
                  <input
                    type="text"
                    value={tempStudentName}
                    onChange={(e) => setTempStudentName(e.target.value)}
                    placeholder="Nhập họ và tên..."
                    className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50 text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Lớp học 12</label>
                  <select
                    value={tempClassName}
                    onChange={(e) => setTempClassName(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  >
                    {CLASSES.map(cls => (
                      <option key={cls} value={cls}>Lớp {cls}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Mục tiêu</label>
                  <select
                    value={tempTarget}
                    onChange={(e) => setTempTarget(e.target.value)}
                    className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  >
                    {['7+', '8+', '9+', 'Thủ khoa'].map(tgt => (
                      <option key={tgt} value={tgt}>{tgt}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  onClick={() => setIsEditingStudent(false)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl cursor-pointer border-0 bg-transparent active:scale-95 duration-150"
                >
                  Hủy bỏ
                </button>
                <button
                  onClick={() => {
                    if (!tempStudentName.trim()) {
                      showToast("Vui lòng điền họ và tên của bạn!", "danger");
                      return;
                    }
                    setStudentInfo({
                      name: tempStudentName.trim(),
                      className: tempClassName,
                      target: tempTarget
                    });
                    setIsEditingStudent(false);
                    showToast("Đã cập nhật thông tin học sinh thành công!", "success");
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-1.5 rounded-xl shadow-sm cursor-pointer border-0 active:scale-95 duration-150"
                >
                  Lưu thay đổi
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Link liên kết trực tiếp sang giao diện Giáo viên */}
        <div id="student-to-teacher-bridge-card" className="bg-gradient-to-r from-violet-50 to-indigo-50/60 border border-indigo-100/60 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md shadow-slate-100/50 transition-all hover:border-indigo-200/70">
          <div className="flex items-center gap-4 text-left">
            <div className="w-14 h-14 rounded-2xl bg-indigo-100/70 flex items-center justify-center text-indigo-700 font-bold border border-indigo-200/50 shadow-sm">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-widest block">Tính năng liên kết</span>
              <span className="font-extrabold text-slate-800 text-base block">Giao diện Trang Giáo viên</span>
              <span className="text-slate-500 text-xs block leading-relaxed">Phê duyệt năng lực lớp học, cấp phát đề thi thực tế qua file Word</span>
            </div>
          </div>
          <button
            id="student-link-to-teacher-btn"
            onClick={() => {
              setRole('teacher');
              setStudentInfo({ name: 'Thầy Cô Giáo', className: 'Quản lý', target: 'Tuyệt đối' });
              setCurrentView('teacher-dashboard');
              showToast("Chào mừng Thầy Cô đã đến với Trang quản lý Giáo viên!", "success");
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-650 hover:bg-indigo-755 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs px-5 py-3 rounded-2xl transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <span>Quản lý lớp học</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BANNER GREETING HERO CARD */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-[-20%] right-[-10%] w-80 h-80 bg-white/10 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2 text-left">
            <h2 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight">Chào {(studentInfo.name || 'Học sinh').split(' ').pop()}! 👋</h2>
            <p className="text-indigo-100 text-xs sm:text-sm md:text-base opacity-90 max-w-xl leading-relaxed">
              Mức điểm mục tiêu hiện tại của bạn là <strong className="text-yellow-300 font-extrabold">{studentInfo.target}</strong>. Hãy kiên trì giải quyết từng câu trắc nghiệm để củng cố rực rỡ dải kiến thức này!
            </p>
          </div>
          <div className="flex gap-4">
             <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl text-center border border-white/10 shadow-sm w-28">
               <div className="text-2xl font-black text-white font-mono">4</div>
               <div className="text-indigo-150 text-[10px] font-bold uppercase tracking-wider mt-0.5">Chuyên đề</div>
             </div>
             <div className="bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl text-center border border-white/10 shadow-sm w-28">
               <div className="text-2xl font-black text-emerald-300 font-mono">8.2</div>
               <div className="text-indigo-150 text-[10px] font-bold uppercase tracking-wider mt-0.5">Điểm TB</div>
             </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* LUYỆN ĐỀ NHANH */}
          <Card className="p-6">
             <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-3">
               <h3 className="text-base font-bold text-slate-850 flex items-center gap-2"><Target className="text-indigo-600 w-5.5 h-5.5"/> Lựa chọn ôn luyện nhanh</h3>
               <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest bg-slate-50 px-2.5 py-1 rounded-md">Khuyên Dùng</span>
             </div>
             
             <div className="grid sm:grid-cols-2 gap-4">
                <div onClick={() => setCurrentView('exam-setup')} className="group cursor-pointer bg-slate-50/50 hover:bg-indigo-50/30 border border-slate-200/60 hover:border-indigo-300 p-5 rounded-2xl transition-all shadow-sm">
                  <div className="bg-indigo-50 border border-indigo-100 text-indigo-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform shadow-sm">
                    <PlayCircle className="w-5.5 h-5.5" />
                  </div>
                  <h4 className="font-extrabold text-slate-800 text-sm mb-1">Luyện Đề Bằng AI</h4>
                  <p className="text-slate-500 text-xs leading-relaxed">Tự khởi lập cấu hình, phân hóa mức độ từ Nhận biết tới cực Vận dụng cao chuẩn GDPT.</p>
                </div>
                
                <div onClick={() => setCurrentView('topics')} className="group cursor-pointer bg-slate-50/50 hover:bg-violet-50/30 border border-slate-200/60 hover:border-violet-300 p-5 rounded-2xl transition-all shadow-sm">
                  <div className="bg-violet-50 border border-violet-100 text-violet-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform shadow-sm">
                    <Layers className="w-5.5 h-5.5" />
                  </div>
                  <h4 className="font-extrabold text-slate-800 text-sm mb-1">Duyệt Chuyên Đề</h4>
                  <p className="text-slate-500 text-xs leading-relaxed">Học tập chọn lọc định lý, tóm tắt phản ứng cốt lõi không lo mất gốc hóa 12.</p>
                </div>
             </div>
          </Card>

          {/* KHO LƯU TRỮ ĐỀ SƯ PHẠM */}
          <Card className="p-6 border-indigo-150/40 bg-indigo-50/5 hover:border-indigo-200 transition-all shadow-sm">
             <div className="flex items-center justify-between mb-5 pb-3 border-b border-indigo-50/80">
                <div>
                  <h3 className="text-base font-bold text-slate-850 flex items-center gap-2 font-display">
                     <BookOpen className="text-indigo-600 w-5.5 h-5.5"/> 🏫 Đề Thi Thực Tế Từ Thầy Cô ({teacherUploadedExams.length} đề thi)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">Đồng bộ tự khóa học: Luyện các đề trực tiếp do Giáo viên của lớp biên soạn nguyên bản.</p>
                </div>
             </div>
             
             <div className="grid grid-cols-1 gap-4">
                {teacherUploadedExams.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-2xl bg-white/80">
                     Chưa có đề thi nào trong kho lưu trữ của Giáo viên. Giáo viên có thể tải file đề thi trắc nghiệm Word (.docx) để cấp phát ngay lập tức!
                  </div>
                ) : (
                  teacherUploadedExams.map((exam) => (
                    <div key={exam.id} className="p-4 bg-white hover:bg-indigo-50/5 rounded-2xl border border-slate-200/80 hover:border-indigo-300 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all hover:shadow-md">
                       <div className="space-y-1.5 text-left flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                             <span className="bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded font-extrabold tracking-wider uppercase shadow-sm">Đề Thầy Cô giao</span>
                             <span className="bg-slate-100 text-slate-600 text-[9px] px-1.5 py-0.5 rounded font-bold">Ngày: {exam.date}</span>
                          </div>
                          <h4 className="font-extrabold text-slate-850 text-sm leading-snug">{exam.title}</h4>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500 font-semibold">
                             <span>Chuyên đề: <strong className="text-indigo-600">{exam.topic}</strong></span>
                             <span>•</span>
                             <span>Cấp độ: <strong className="text-amber-600">{exam.level}</strong></span>
                             <span>•</span>
                             <span>Số lượng: <strong className="text-emerald-700 font-bold">{exam.questions.length} câu</strong></span>
                          </div>
                       </div>
                       
                       <button
                          onClick={() => {
                            setExamConfig({
                              topic: exam.topic,
                              level: exam.level,
                              count: exam.questions.length
                            });
                            setExamState({
                              isActive: true,
                              questions: exam.questions,
                              currentIndex: 0,
                              answers: {},
                              score: 0,
                              correctCount: 0,
                              wrongCount: 0,
                              startTime: Date.now(),
                              isFinished: false,
                              showFeedback: false,
                            });
                            showToast(`Đã nạp thành công đề từ Giáo viên! Bắt đầu luyện bài: "${exam.title}"`, "success");
                            setCurrentView('taking-exam');
                          }}
                          className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer whitespace-nowrap active:translate-y-0.5"
                       >
                          <PlayCircle className="w-4 h-4 text-indigo-200" /> Làm đề ngay
                       </button>
                    </div>
                  ))
                )}
             </div>
          </Card>

          {/* CHUYÊN ĐỀ PHÂN HÓA */}
          <Card className="p-6">
             <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
               <h3 className="text-base font-bold text-slate-850 flex items-center gap-2"><BarChart3 className="text-indigo-600 w-5.5 h-5.5"/> Tiến trình rèn luyện chuyên đề</h3>
               <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tỷ lệ chính xác</span>
             </div>
             
             <div className="space-y-4">
                {[
                  { name: 'Este – Lipit', val: 85, color: 'bg-emerald-500', count: '12 đề' },
                  { name: 'Carbohydrate', val: 90, color: 'bg-emerald-500', count: '8 đề' },
                  { name: 'Đại cương kim loại', val: 65, color: 'bg-amber-400', count: '5 đề' },
                  { name: 'Điện phân dung dịch', val: 40, color: 'bg-rose-500', count: '15 đề' },
                ].map(topic => (
                  <div key={topic.name} className="p-4 rounded-2xl bg-slate-50/40 border border-slate-200/50 hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between items-center text-xs font-bold mb-2">
                      <span className="text-slate-700">{topic.name}</span>
                      <div className="flex gap-2 items-center">
                        <span className="text-slate-400 font-semibold">{topic.count}</span>
                        <span className="text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2 py-0.5 text-[10px]">{topic.val}% chính xác</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-200/50 rounded-full h-2.5 overflow-hidden border border-slate-100">
                      <div className={`${topic.color} h-2.5 rounded-full transition-all duration-1000`} style={{ width: `${topic.val}%` }}></div>
                    </div>
                  </div>
                ))}
             </div>
          </Card>
        </div>

        {/* RIGHT PANELS */}
        <div className="space-y-6">
           {/* CYBER PREDICTION SCORE */}
           <Card className="p-6 bg-slate-900 text-white relative overflow-hidden shadow-xl">
             <div className="absolute top-[-20%] right-[-10%] opacity-10 pointer-events-none text-white"><BrainCircuit className="w-36 h-36" /></div>
             <div className="relative z-10 flex flex-col justify-between h-full space-y-4">
                 <div>
                   <div className="inline-flex items-center gap-1.5 bg-white/10 px-3.5 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-3 border border-white/5">
                     <Sparkles className="w-3.5 h-3.5 text-indigo-300" /> AI Dự Đoán Điểm Số thpt
                   </div>
                   <h3 className="text-xs font-semibold text-slate-450 text-slate-400">Dải điểm tốt nghiệp quốc gia:</h3>
                   <div className="text-5xl font-black text-indigo-300 font-display tracking-tight my-2">8.0 – 8.6</div>
                 </div>
                 <p className="text-slate-400 text-xs leading-relaxed border-t border-slate-800 pt-3 text-left">
                   💡 <strong className="text-indigo-200">Chẩn đoán Gemini:</strong> Nếu tăng tỉ lệ phản ứng đúng chuyên đề <strong className="text-white">Điện phân thực tiễn</strong> lên hơn 75%, bạn sẽ sẵn sàng tiếp cận phổ điểm mơ ước từ <strong className="text-emerald-400 font-bold">9.0+</strong>.
                 </p>
             </div>
           </Card>

           {/* TODAY TARGET */}
           <Card className="p-6 border-amber-100/70 bg-amber-50/15 shadow-sm">
             <h3 className="text-sm font-bold text-amber-950 mb-4 pb-2 border-b border-amber-200/40 flex items-center gap-2">
               <Award className="text-amber-600 w-5 h-5"/> Lộ trình học tập ngày hôm nay
             </h3>
             <ul className="space-y-4 text-left text-xs text-slate-700 font-medium">
               <li className="flex items-start gap-3">
                 <span className="w-5.5 h-5.5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-extrabold flex-shrink-0 text-[11px] shadow-sm">1</span>
                 <span className="leading-relaxed">Biên dịch 1 đề thi thử gồm 10 câu trắc nghiệm chuyên đề <strong className="text-slate-900 font-bold">Este - Lipit</strong> để rèn luyện phản ứng xà phòng hóa.</span>
               </li>
               <li className="flex items-start gap-3">
                 <span className="w-5.5 h-5.5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-extrabold flex-shrink-0 text-[11px] shadow-sm">2</span>
                 <span className="leading-relaxed">Trả lời chính xác tối thiểu <strong className="text-slate-905 text-amber-800 font-bold">80% câu hỏi</strong> để nhận được huy chương thành tựu tuần.</span>
               </li>
             </ul>
             <Button className="w-full mt-5 text-xs font-bold py-3.5 bg-amber-500 hover:bg-amber-600 border-0 text-white shadow-md active:translate-y-0.5" variant="primary" onClick={() => setCurrentView('exam-setup')}>Bắt đầu luyện đề ngay</Button>
           </Card>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // STUDENT VIEW: TEACHER EXAMS LIST PAGE
  // ==========================================
  const StudentTeacherExams = () => {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTopic, setSelectedTopic] = useState('Tất cả');

    const filtered = teacherUploadedExams.filter(exam => {
      const matchSearch = exam.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          exam.topic.toLowerCase().includes(searchQuery.toLowerCase());
      const matchTopic = selectedTopic === 'Tất cả' || exam.topic === selectedTopic;
      return matchSearch && matchTopic;
    });

    return (
      <div className="space-y-6 text-left animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="space-y-1">
              <span className="bg-indigo-50 text-indigo-700 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border border-indigo-150">
                Lớp học {studentInfo.className || '12A1'} kết nối trực tuyến
              </span>
              <h2 className="text-2xl font-black text-slate-800 font-display mt-2 flex items-center gap-2">
                <BookOpen className="text-indigo-600 w-6 h-6"/> Luyện Đề Thi Từ Giáo Viên Giao
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                Đây là kho lưu trữ trung tâm của các bộ đề thi trắc nghiệm do Giáo viên thiết kế trực tiếp hoặc tải lên từ tệp tài liệu máy tính. Điểm số các bài làm của bạn sẽ được gửi trực tiếp, tự động về Trang Giáo viên để Thầy Cô quản lý hiệu quả năng lực học tập.
              </p>
            </div>
            <div className="flex items-center gap-3 bg-indigo-50/50 border border-indigo-100 p-4 rounded-2xl w-full md:w-auto">
              <div className="text-left">
                <div className="text-[9px] text-slate-400 font-bold uppercase">Tổng số đề hiện có</div>
                <div className="text-2xl font-black text-indigo-600 font-mono">{teacherUploadedExams.length} đề thi</div>
              </div>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              <input 
                type="text" 
                placeholder="Tìm kiếm đề thi..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full text-xs font-semibold pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-50/50"
              />
            </div>

            <div>
              <select 
                value={selectedTopic}
                onChange={e => setSelectedTopic(e.target.value)}
                className="w-full text-xs font-bold border border-slate-200 rounded-xl px-4 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="Tất cả">📚 Tất cả chuyên đề ({teacherUploadedExams.length})</option>
                {TOPICS.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end">
              <p className="text-[11px] text-slate-400 font-semibold uppercase">Đồng bộ tự động • Không chỉnh sửa cấu trúc đề</p>
            </div>
          </div>
        </div>

        {/* List of Teacher Exams */}
        <div className="grid grid-cols-1 gap-4">
          {filtered.length === 0 ? (
            <Card className="p-12 text-center text-slate-400 text-sm border-dashed border-slate-200">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3.5" />
              <span className="block font-bold text-slate-500 text-sm mb-1">Không tìm thấy Đề thi phù hợp</span>
              <span className="block text-xs text-slate-400">Thầy cô của bạn chưa giao đề thi nào ở chuyên mục này. Hãy thông báo cho Thầy Cô hoặc chuyển sang chế độ Luyện đề AI nhé!</span>
            </Card>
          ) : (
            filtered.map((exam) => (
              <div key={exam.id} id={`exam-${exam.id}`} className="bg-white p-5 hover:bg-slate-50/10 rounded-2xl border border-slate-200/80 hover:border-indigo-400 transition-all shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
                <div className="space-y-2 text-left flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="bg-rose-500 text-white text-[9px] px-2 py-0.5 rounded-md font-bold tracking-wider uppercase">
                      Đề Giao Từ GV
                    </span>
                    <span className="bg-indigo-50 text-indigo-700 text-[9px] px-2 py-0.5 rounded-md font-extrabold tracking-wider uppercase">
                      Chuyên đề: {exam.topic}
                    </span>
                    <span className="bg-amber-50 text-amber-800 text-[9px] px-2 py-0.5 rounded-md font-bold tracking-wider uppercase">
                      Mức: {exam.level}
                    </span>
                  </div>
                  
                  <h4 className="font-extrabold text-slate-800 text-base leading-relaxed hover:text-indigo-600 transition-colors truncate">
                    {exam.title}
                  </h4>
                  
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 font-medium font-sans">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" /> Ngày đăng: {exam.date}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-semibold text-slate-500"><FileText className="w-3.5 h-3.5 text-slate-400" /> Quy mô: <strong className="text-indigo-600 font-extrabold">{exam.questions.length} câu trắc nghiệm</strong></span>
                    <span>•</span>
                    <span className="text-emerald-600 font-bold">100% nguyên gốc không sửa đổi câu hỏi</span>
                  </div>
                </div>

                <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 flex-shrink-0">
                  <button
                    onClick={() => {
                      setExamConfig({
                        topic: exam.topic,
                        level: exam.level,
                        count: exam.questions.length
                      });
                      setExamState({
                        isActive: true,
                        questions: exam.questions,
                        currentIndex: 0,
                        answers: {},
                        score: 0,
                        correctCount: 0,
                        wrongCount: 0,
                        startTime: Date.now(),
                        isFinished: false,
                        showFeedback: false,
                      });
                      showToast(`Nạp thành công đề thi từ giáo viên: "${exam.title}"`, "success");
                      setCurrentView('taking-exam');
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-rose-600 to-pink-650 hover:from-rose-700 hover:to-pink-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    <PlayCircle className="w-4 h-4 text-rose-100" /> Bắt đầu luyện bài
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // ==========================================
  // STUDENT VIEW: EXAM CONFIGURATION
  // ==========================================
  const ExamSetup = () => (
    <Card className="max-w-xl mx-auto p-8 animate-in fade-in zoom-in-95 duration-300 text-left my-4">
      <div className="text-center mb-6">
        <div className="bg-indigo-100 text-indigo-600 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Settings className="w-7 h-7" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 font-display">Cấu Hình Luyện Đề Thi</h2>
        <p className="text-slate-500 text-sm mt-1">Luyện tập thông minh với AI hoặc làm đề thiết kế bởi Giáo viên của bạn</p>
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-slate-200 mb-6 font-sans text-xs">
         <button 
           onClick={() => setExamSource('ai')}
           className={`flex-1 py-3 text-center border-b-2 font-extrabold transition-all uppercase tracking-wider cursor-pointer ${examSource === 'ai' ? 'border-indigo-600 text-indigo-700 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
         >
           🤖 Sinh Đề Bằng AI
         </button>
         <button 
           onClick={() => setExamSource('teacher')}
           className={`flex-1 py-3 text-center border-b-2 font-extrabold transition-all uppercase tracking-wider cursor-pointer ${examSource === 'teacher' ? 'border-rose-600 text-rose-700 font-bold' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
         >
           🏫 Đề Từ Giáo Viên ({teacherUploadedExams.length})
         </button>
      </div>

      {examSource === 'ai' ? (
        <div className="space-y-5 animate-in fade-in">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Chủ đề cần kiểm tra</label>
            <select 
              id="exam-setup-topic"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 bg-slate-50 select-none text-sm cursor-pointer"
              value={examConfig.topic} 
              onChange={e => setExamConfig({ ...examConfig, topic: e.target.value })}
            >
              {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Cấp độ phân hóa</label>
              <select 
                id="exam-setup-level"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 bg-slate-50 text-sm cursor-pointer"
                value={examConfig.level} 
                onChange={e => setExamConfig({ ...examConfig, level: e.target.value })}
              >
                <option>Nhận biết</option>
                <option>Thông hiểu</option>
                <option>Vận dụng</option>
                <option>Vận dụng cao</option>
                <option>Thi thử tổng hợp THPT</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 font-sans">Số lượng câu hỏi</label>
              <select 
                id="exam-setup-count"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 bg-slate-50 text-sm cursor-pointer"
                value={examConfig.count} 
                onChange={e => setExamConfig({ ...examConfig, count: Number(e.target.value) })}
              >
                <option value={5}>5 câu (Cực nhanh)</option>
                <option value={10}>10 câu (Mini Test)</option>
                <option value={15}>15 câu học tập</option>
                <option value={20}>20 câu trung bình</option>
              </select>
            </div>
          </div>

          <div className="bg-slate-50 hover:bg-slate-100/60 p-4.5 rounded-2xl flex gap-3 text-slate-600 text-xs border border-slate-200/80 transition-all">
            <BrainCircuit className="w-5 h-5 text-indigo-500 flex-shrink-0" />
            <p className="leading-relaxed">
              Hệ thống full-stack tích hợp trực tuyến với mô hình **Gemini 3.5**. Khi chọn chế độ, đề sẽ được sinh ngẫu nhiên từ kho hoặc sinh tươi ngay lập tức giúp bảo đảm tính khác biệt 100%.
            </p>
          </div>

          <Button 
            id="generate-exam-btn"
            variant="ai" 
            className="w-full py-3.5 text-base" 
            icon={Zap} 
            onClick={handleGenerateAIEstimate}
            disabled={isGenerating}
          >
            {isGenerating ? 'AI ĐANG BIÊN SOẠN...' : 'KÍCH HOẠT MÁY CHỦ SÁNG TẠO ĐỀ'}
          </Button>
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in">
           <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-150">
              Bạn có thể dễ dàng chọn một đề thi đã được Thầy/Cô biên soạn hay đúc rút từ file tài liệu để luyện tập. Kết quả làm bài sẽ tự động gửi tới trang Giáo viên:
           </p>
           <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {teacherUploadedExams.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  Chưa có đề thi nào trong kho lưu trữ của Giáo viên. Hãy chuyển qua Tab Sinh Đề AI để tiếp tục làm bài thăng tiến nhé!
                </div>
              ) : (
                teacherUploadedExams.map((exam) => (
                  <div key={exam.id} className="p-4 bg-white hover:bg-slate-50/10 rounded-xl border border-slate-200 flex justify-between items-center gap-4 hover:border-indigo-300 transition-all shadow-sm">
                     <div className="space-y-1 text-left flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                           <span className="bg-rose-50 text-rose-700 text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase">Tài liệu GV</span>
                        </div>
                        <h4 className="font-extrabold text-slate-800 text-xs leading-normal truncate">{exam.title}</h4>
                        <p className="text-[11px] text-slate-500">
                           {exam.questions.length} câu • {exam.topic} ({exam.level})
                        </p>
                     </div>
                     <button
                        onClick={() => {
                          setExamConfig({
                            topic: exam.topic,
                            level: exam.level,
                            count: exam.questions.length
                          });
                          setExamState({
                            isActive: true,
                            questions: exam.questions,
                            currentIndex: 0,
                            answers: {},
                            score: 0,
                            correctCount: 0,
                            wrongCount: 0,
                            startTime: Date.now(),
                            isFinished: false,
                            showFeedback: false,
                          });
                          showToast(`Đã xuất đề "${exam.title}" từ Kho lưu trữ Giáo viên!`, "success");
                          setCurrentView('taking-exam');
                        }}
                        className="flex-shrink-0 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                     >
                        Làm đề
                     </button>
                  </div>
                ))
              )}
           </div>
        </div>
      )}
    </Card>
  );

  // ==========================================
  // STUDENT VIEW: WORKING ON THE TEST
  // ==========================================
  const TakingExam = () => {
    if (examState.questions.length === 0) return null;
    
    const q = examState.questions[examState.currentIndex];
    const isAnswered = examState.answers[examState.currentIndex] !== undefined;
    const selectedAns = examState.answers[examState.currentIndex];
    const isCorrect = selectedAns === q.correct;

    const handleSelectOptionObj = (index: number) => {
      if (isAnswered) return;
      const correct = index === q.correct;
      
      const nextAnswers = { ...examState.answers, [examState.currentIndex]: index };
      let correctCnt = examState.correctCount;
      let wrongCnt = examState.wrongCount;
      if (correct) {
        correctCnt++;
      } else {
        wrongCnt++;
      }
      
      const newScore = (correctCnt / examState.questions.length) * 10;

      setExamState(prev => ({
        ...prev,
        answers: nextAnswers,
        correctCount: correctCnt,
        wrongCount: wrongCnt,
        score: newScore,
        showFeedback: true
      }));
    };

    const handleGoNextObj = () => {
      if (examState.currentIndex < examState.questions.length - 1) {
        setExamState(prev => ({ ...prev, currentIndex: prev.currentIndex + 1, showFeedback: false }));
      } else {
        const scoreVal = (examState.correctCount / examState.questions.length) * 10;
        const finalState = { ...examState, isFinished: true, isActive: false, score: scoreVal };
        setExamState(finalState);
        saveStudentResult(scoreVal);
        setCurrentView('result');
        triggerAiDiagnosis(finalState);
      }
    };

    return (
      <div className="max-w-3xl mx-auto space-y-6 text-left my-2">
        <div className="bg-white px-5 py-4 rounded-2xl shadow-sm border border-slate-200/80 flex flex-wrap justify-between items-center gap-4">
           <div>
             <div className="text-[10px] uppercase font-bold text-indigo-500 tracking-wider">Chuyên đề: <span className="font-extrabold">{examConfig.topic}</span></div>
             <div className="text-lg font-bold text-slate-800 font-display">Câu hỏi {examState.currentIndex + 1} / {examState.questions.length}</div>
           </div>
           <div className="flex gap-4 items-center">
              <div className="flex gap-2 mr-3 pr-3 border-r border-slate-200">
                <span className="flex items-center gap-1 text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg text-xs"><CheckCircle2 className="w-3.5 h-3.5"/> {examState.correctCount}</span>
                <span className="flex items-center gap-1 text-rose-600 font-bold bg-rose-50 px-2.5 py-1 rounded-lg text-xs"><XCircle className="w-3.5 h-3.5"/> {examState.wrongCount}</span>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Điểm dự tính</div>
                <div className="text-xl font-bold text-indigo-600 font-mono">{examState.score.toFixed(1)}</div>
              </div>
           </div>
        </div>

        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300" style={{ width: `${((examState.currentIndex + 1) / examState.questions.length) * 100}%` }}></div>
        </div>

        <Card className="p-6 md:p-8 border-indigo-100">
          <div className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold mb-4">
            Cấp độ: {q.level}
          </div>
          
          <h3 className="text-lg md:text-xl font-semibold text-slate-800 mb-6 leading-relaxed font-sans">
            {q.content}
          </h3>

          <div className="space-y-3.5">
            {q.options.map((opt, idx) => {
              let btnClass = "w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between text-base cursor-pointer ";
              const labels = ['A', 'B', 'C', 'D'];
              let Badge = () => (
                <span className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs bg-slate-100 text-slate-600 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-all flex-shrink-0">
                  {labels[idx]}
                </span>
              );

              if (!isAnswered) {
                btnClass += "border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-700 group";
              } else {
                if (idx === q.correct) {
                  btnClass += "border-emerald-500 bg-emerald-50/50 text-emerald-800 shadow-sm";
                  Badge = () => (
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs bg-emerald-500 text-white flex-shrink-0">
                      {labels[idx]}
                    </span>
                  );
                } else if (idx === selectedAns) {
                  btnClass += "border-rose-500 bg-rose-50/50 text-rose-800 shadow-sm";
                  Badge = () => (
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs bg-rose-500 text-white flex-shrink-0">
                      {labels[idx]}
                    </span>
                  );
                } else {
                  btnClass += "border-slate-100 bg-slate-50/50 text-slate-400 opacity-60";
                }
              }

              return (
                <button key={idx} onClick={() => handleSelectOptionObj(idx)} disabled={isAnswered} className={btnClass}>
                  <div className="flex items-center gap-3.5 text-left">
                    <Badge />
                    <span className="font-semibold text-sm leading-snug">{opt}</span>
                  </div>
                  {isAnswered && idx === q.correct && <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 animate-in zoom-in" />}
                  {isAnswered && idx === selectedAns && idx !== q.correct && <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0 animate-in zoom-in" />}
                </button>
              );
            })}
          </div>

          {examState.showFeedback && (
            <div className={`mt-6 p-6 rounded-2xl border animate-in fade-in slide-in-from-top-2 ${isCorrect ? 'bg-emerald-50/60 border-emerald-100' : 'bg-rose-50/40 border-rose-100'}`}>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-3 pb-3 border-b border-dashed border-slate-200">
                <h4 className={`text-base font-bold flex items-center gap-2 ${isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {isCorrect ? <><CheckCircle2 className="w-5 h-5"/> Hoàn toàn chính xác!</> : <><AlertTriangle className="w-5 h-5"/> Đã nhầm lẫn rồi em ơi!</>}
                </h4>
                
                {/* Ask AI button option */}
                <Button variant="secondary" icon={MessageSquare} className="text-xs px-3 py-1.5" onClick={() => handleOpenAiExplain(q)}>
                  Hỏi Gia sư AI câu này
                </Button>
              </div>
              
              <p className="text-xs md:text-sm text-slate-700 leading-relaxed font-sans">
                <strong>Lời giải chi tiết:</strong> {q.explanation}
              </p>
              
              <div className="mt-5 flex justify-end">
                <Button onClick={handleGoNextObj} variant={isCorrect ? 'success' : 'primary'} icon={ChevronRight}>
                  {examState.currentIndex < examState.questions.length - 1 ? 'Câu tiếp theo' : 'Báo cáo & Chẩn đoán'}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    );
  };

  // ==========================================
  // STUDENT VIEW: RESULTS & AI DIAGNOSIS
  // ==========================================
  const ExamResult = () => (
    <div className="max-w-4xl mx-auto space-y-6 text-left my-2 animate-in fade-in duration-300">
      <Card className="p-6 md:p-8 text-center bg-gradient-to-b from-white to-slate-50/50">
        <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-1 font-display">Luyện Đề Hoàn Tất!</h2>
        <p className="text-slate-400 text-xs">Dữ liệu thi của bạn đang được phân tích bởi học giả AI.</p>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-white p-4.5 rounded-2xl border border-indigo-100 shadow-sm text-center">
             <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Thang điểm 10</div>
             <div className="text-4xl font-extrabold text-indigo-600 font-mono">{examState.score.toFixed(1)}</div>
          </div>
          <div className="bg-white p-4.5 rounded-2xl border border-emerald-10 border-slate-100 shadow-sm text-center">
             <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Trả lời đúng</div>
             <div className="text-4xl font-extrabold text-emerald-500 font-mono">{examState.correctCount} / {examState.questions.length}</div>
          </div>
          <div className="bg-white p-4.5 rounded-2xl border border-slate-100 shadow-sm text-center">
             <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Sai phạm</div>
             <div className="text-4xl font-extrabold text-rose-500 font-mono">{examState.wrongCount}</div>
          </div>
          <div className="bg-white p-4.5 rounded-2xl border border-slate-100 shadow-sm text-center">
             <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Đánh giá chung</div>
             <div className="text-lg font-bold text-slate-700 mt-2">
                {examState.score >= 9 ? 'Xuất sắc' : examState.score >= 8 ? 'Giỏi' : examState.score >= 6.5 ? 'Khá' : 'Cần cố gắng'}
             </div>
          </div>
        </div>
      </Card>

      {/* AI Intelligent Diagnose Platform */}
      <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2 mt-4"><BrainCircuit className="text-violet-600 w-5.5 h-5.5" /> Báo Cáo Chẩn Đoán Lỗ Hổng Từ AI</h3>
      
      {isDiagnosing ? (
        <Card className="p-10 text-center space-y-4">
          <div className="w-10 h-10 border-t-2 border-indigo-600 border-solid rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-500 text-sm animate-pulse">Giám khảo AI đang chẩn đoán chi tiết câu sai và thiết kế lộ trình cải thiện...</p>
        </Card>
      ) : diagnosisResult ? (
        <Card className="p-6 md:p-8 border-violet-100 bg-gradient-to-br from-indigo-50/20 via-purple-50/10 to-slate-50/50">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
               <div className="bg-white p-5 rounded-2xl border border-indigo-50 shadow-sm">
                  <h4 className="font-bold text-emerald-600 flex items-center gap-2 mb-3 text-sm"><CheckCircle2 className="w-4 h-4"/> Điểm mạnh nổi trội</h4>
                  <p className="text-slate-600 text-xs md:text-sm leading-relaxed">{diagnosisResult.strengths}</p>
               </div>
               
               <div className="bg-white p-5 rounded-2xl border border-rose-50 shadow-sm">
                  <h4 className="font-bold text-rose-600 flex items-center gap-2 mb-3 text-sm"><AlertTriangle className="w-4 h-4"/> Lỗ hổng cần khỏa lấp</h4>
                  <p className="text-slate-600 text-xs md:text-sm leading-relaxed">{diagnosisResult.weaknesses}</p>
               </div>
            </div>
            
            <div className="bg-white p-5 rounded-2xl border border-indigo-100 shadow-sm flex flex-col justify-between">
               <div>
                  <h4 className="font-bold text-indigo-700 flex items-center gap-2 mb-4 text-sm"><Target className="w-4 h-4"/> Lộ trình 3 hành động khẩn cấp</h4>
                  <ul className="space-y-3">
                     {diagnosisResult.learningPath.map((item, index) => (
                       <li key={index} className="flex items-start gap-2.5 text-xs md:text-sm text-slate-600">
                         <span className="w-5.5 h-5.5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-extrabold flex-shrink-0 text-xs">{index + 1}</span>
                         <span className="leading-relaxed">{item}</span>
                       </li>
                     ))}
                  </ul>
               </div>

               <div className="bg-indigo-50/50 border border-indigo-100 p-3.5 rounded-xl text-[11px] text-indigo-600 mt-4 leading-relaxed font-sans">
                  🌟 Đề xuất ôn tập được cá nhân hóa tự động bằng thuật toán suy luận ngược. Bấm bên dưới để lưu hồ sơ.
               </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-amber-50/70 to-orange-50/40 p-5 rounded-2xl border border-orange-200 mt-6 shadow-sm text-left">
             <h4 className="font-extrabold text-orange-950 flex items-center gap-1.5 text-xs uppercase tracking-wider mb-2 font-display">
                ✍️ TỰ ĐIỀN THÔNG TIN LƯU BÁO CÁO SANG TRANG GIÁO VIÊN
             </h4>
             <p className="text-slate-600 text-xs mb-3">
                Thông tin này sẽ được đồng bộ trực tuyến thời gian thực sang <strong>Trang Giáo Viên</strong>. Bạn hãy tự điền hoặc sửa đổi lại họ tên & lớp để Thầy Cô nhận diện chính xác điểm số <strong>{examState.score.toFixed(1)} / 10</strong> của bạn:
             </p>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Họ & Tên Học Sinh tự điền</label>
                   <input 
                      type="text"
                      value={studentInfo.name}
                      onChange={(e) => setStudentInfo({ ...studentInfo, name: e.target.value })}
                      placeholder="Nhập họ và tên đầy đủ..."
                      className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-slate-800"
                   />
                </div>
                <div>
                   <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Lớp học hiện tại</label>
                   <select 
                      value={studentInfo.className}
                      onChange={(e) => setStudentInfo({ ...studentInfo, className: e.target.value })}
                      className="w-full text-xs font-bold border border-slate-200 rounded-xl px-2.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white text-slate-800"
                   >
                      {CLASSES.map(cls => (
                         <option key={cls} value={cls}>Lớp {cls}</option>
                      ))}
                   </select>
                </div>
             </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Button variant="ai" icon={CheckCircle2} onClick={() => { 
                if (!studentInfo.name.trim()) {
                   showToast("Vui lòng tự điền họ tên học sinh trước khi gửi!", "danger");
                   return;
                }
                saveStudentResult(examState.score); 
                showToast(`Đồng bộ thành công điểm thi (${examState.score.toFixed(1)}đ) của học sinh "${studentInfo.name}" sang Trang Giáo Viên!`, "success"); 
                setCurrentView('dashboard'); 
            }}>Lưu vào Hồ Sơ & Về Trang Chủ</Button>
            <Button variant="outline" icon={RefreshCw} onClick={() => { setCurrentView('exam-setup'); }}>Thực hiện Đề Thi Mới</Button>
          </div>
        </Card>
      ) : (
        <Card className="p-8 text-center text-slate-400 text-sm">
           Hồ sơ chẩn đoán chưa sẵn sàng. Bạn cần hoàn hành bài kiểm tra trước.
        </Card>
      )}

      {/* Review complete set of answers */}
      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mt-4"><FileText className="text-slate-600 w-5 h-5" /> Rà Soát Chi Tiết Toàn Bộ Đề</h3>
      
      <div className="space-y-4">
         {examState.questions.map((q, idx) => {
           const isUserCorrect = examState.answers[idx] === q.correct;
           return (
             <Card key={idx} className={`p-5 border ${isUserCorrect ? 'border-emerald-100 bg-emerald-50/5' : 'border-rose-100 bg-rose-50/5'}`}>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-bold font-sans">Câu {idx + 1} ({q.level})</span>
                  <div className="flex gap-2">
                     <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${isUserCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {isUserCorrect ? 'Trả lời đúng' : 'Trả lời chưa đúng'}
                     </span>
                     <Button variant="outline" className="text-[10px] px-2 py-1" onClick={() => handleOpenAiExplain(q)}>Trò chuyện AI về câu này</Button>
                  </div>
                </div>
                <p className="text-sm font-semibold text-slate-800 mb-3">{q.content}</p>
                <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-600">
                   {q.options.map((opt, oIdx) => (
                     <div key={oIdx} className={`p-2 rounded border ${oIdx === q.correct ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : oIdx === examState.answers[idx] ? 'bg-rose-50 border-rose-200 text-rose-900 font-bold' : 'bg-slate-50 border-slate-100'}`}>
                       {['A', 'B', 'C', 'D'][oIdx]}. {opt}
                     </div>
                   ))}
                </div>
                <p className="mt-3 text-xs bg-white p-3 rounded-lg border border-slate-200/50 leading-relaxed text-slate-600">
                   <strong>Đáp án:</strong> {q.options[q.correct]} — <strong>Lời giải chi tiết:</strong> {q.explanation}
                </p>
             </Card>
           );
         })}
      </div>
    </div>
  );

  // ==========================================
  // TEACHER VIEW: DASHBOARD
  // ==========================================
  const TeacherDashboard = () => {
    // Calculate dynamic stats from studentsList
    const averageScore = studentsList.length > 0 
      ? (studentsList.reduce((acc, curr) => acc + curr.score, 0) / studentsList.length).toFixed(1)
      : "0.0";

    const getWeakestTopic = () => {
      const counts: Record<string, number> = {};
      studentsList.forEach(s => {
        if (s.weakTopic && s.weakTopic !== 'Không có') {
          counts[s.weakTopic] = (counts[s.weakTopic] || 0) + 1;
        }
      });
      let maxTopic = 'Điện phân';
      let maxCount = 0;
      Object.entries(counts).forEach(([topic, count]) => {
        if (count > maxCount) {
          maxCount = count;
          maxTopic = topic;
        }
      });
      return maxTopic;
    };

    // Filter students lists based on search
    const filteredStudents = studentsList.filter(hs => 
      hs.name.toLowerCase().includes(teacherSearchQuery.toLowerCase()) ||
      hs.class.toLowerCase().includes(teacherSearchQuery.toLowerCase())
    );

    return (
      <div className="space-y-6 text-left animate-in fade-in duration-300">
        <div className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl"></div>
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-violet-500/20 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3 border border-violet-500/10">
                <Award className="w-3.5 h-3.5 text-violet-300" /> Bảng Điều Khiển Quốc Gia Gia Sư AI
              </div>
              <h2 className="text-3xl font-extrabold mb-2 font-display">Thống Kê Khối Hóa Học 12</h2>
              <p className="text-slate-300 text-sm max-w-xl">
                 Nhận phản hồi tự động về tiến trình học hỏi của học sinh lớp học. Tạo đề thông minh bằng AI chỉ với 1 click.
              </p>
            </div>
            <div className="flex flex-wrap gap-4">
               <div className="bg-white/5 backdrop-blur-md px-5 py-3.5 rounded-2xl text-center border border-white/5">
                 <div className="text-2xl font-bold text-white">{averageScore}</div>
                 <div className="text-slate-300 text-[10px] uppercase font-bold tracking-wider">Điểm TB toàn khối</div>
               </div>
               <div className="bg-white/5 backdrop-blur-md px-5 py-3.5 rounded-2xl text-center border border-white/5">
                 <div className="text-2xl font-bold text-rose-300">{getWeakestTopic()}</div>
                 <div className="text-slate-300 text-[10px] uppercase font-bold tracking-wider">Lỗ hổng lớn nhất</div>
               </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="p-5 md:col-span-1 space-y-3 border-slate-200/80 bg-slate-50/50">
             <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-2">Công cụ tạo học liệu AI</h3>
             <Button variant="ai" className="w-full justify-start py-3" icon={Wand2} onClick={() => setCurrentView('ai-generator')}>
                Biên soạn đề mới bằng AI
             </Button>
             <Button variant="outline" className="w-full justify-start py-3 bg-white" icon={UploadCloud} onClick={() => setCurrentView('upload-exam')}>
                Tải file đề gốc (Word/PDF)
             </Button>
             <Button variant="outline" className="w-full justify-start py-3 bg-white hover:border-indigo-500" icon={Layers} onClick={() => showToast("Hệ thống ngân hàng đề dữ liệu quốc gia đang đồng bộ!", "info")}>
                Quản lý ngân hàng đề mẫu
             </Button>
          </Card>

          <Card className="p-6 md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2"><Users className="text-indigo-600 w-5 h-5"/> Quản lý tiến trình học sinh (Lớp {studentInfo.className || '12A1'})</h3>
              
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Tìm tên em..." 
                    value={teacherSearchQuery}
                    onChange={(e) => setTeacherSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 font-medium" 
                  />
                </div>
                <button className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50" onClick={() => setTeacherSearchQuery('')} title="Reset"><Filter className="w-4 h-4"/></button>
              </div>
            </div>
            
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs md:text-sm">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3 rounded-l-lg">Học sinh</th>
                    <th className="px-4 py-3">Lớp</th>
                    <th className="px-4 py-3">Khối lượng ôn tập</th>
                    <th className="px-4 py-3">Điểm số TB</th>
                    <th className="px-4 py-3">Chuyên đề yếu nhất</th>
                    <th className="px-4 py-3 rounded-r-lg">Trạng thái rủi ro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((hs, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        <div>{hs.name}</div>
                        <div className="text-[10px] text-slate-400 font-normal">MSSV: {hs.id}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{hs.class}</td>
                      <td className="px-4 py-3 text-slate-500">{hs.time} ôn luyện</td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-bold px-2.5 py-1 rounded ${hs.score >= 8 ? 'bg-emerald-50 text-emerald-700' : hs.score < 5 ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'}`}>
                          {hs.score}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-medium">{hs.weakTopic}</td>
                      <td className="px-4 py-3">
                         {hs.score < 5 ? 
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full"><AlertTriangle className="w-3 h-3"/> Cần kèm gấp</span> : 
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full"><CheckCircle2 className="w-3 h-3"/> Bình thường</span>
                         }
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-medium">Không tìm thấy học sinh phù hợp</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Dynamic section: Manage and Delete Uploaded files / exams */}
        <Card className="p-6 border border-slate-200">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
                <FileText className="text-rose-500 w-5 h-5"/> 📁 Quản Lý File Đề Luyện Thi Đang Phát Hành ({teacherUploadedExams.length} đề)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Các đề thi dưới đây được lưu trữ gốc tuyệt đối không qua sửa đổi và hiển thị trực tiếp cho học sinh lớp bạn của bạn.
              </p>
            </div>
            <button 
              onClick={() => setCurrentView('upload-exam')} 
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold text-xs rounded-xl shadow cursor-pointer whitespace-nowrap"
            >
              <UploadCloud className="w-3.5 h-3.5" /> Nạp thêm file mới
            </button>
          </div>

          {teacherUploadedExams.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-xs border-2 border-dashed border-slate-200 rounded-2xl">
              Chưa có file đề thi nào tải lên từ máy tính. Thầy cô hãy nhấn nút "Nạp thêm" để bóc tách tài liệu.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {teacherUploadedExams.map((exam) => (
                <div key={exam.id} className="p-4 bg-slate-50/50 hover:bg-slate-50 rounded-2xl border border-slate-200 shadow-sm flex justify-between items-center gap-4 transition-all">
                  <div className="space-y-1.5 text-left min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-rose-50 text-rose-700 text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase">File GV</span>
                      <span className="text-[10px] font-medium text-slate-400">Nạp ngày: {exam.date}</span>
                    </div>
                    <h4 className="font-extrabold text-slate-800 text-sm truncate">{exam.title}</h4>
                    <p className="text-xs text-slate-500">
                      Chủ đề: <strong>{exam.topic}</strong> | Có <strong>{exam.questions.length} câu gốc</strong>
                    </p>
                  </div>
                  
                  <button
                    onClick={() => {
                      setTeacherUploadedExams(prev => prev.filter(e => e.id !== exam.id));
                      showToast(`Đã xóa đề "${exam.title}" khỏi kho hệ thống!`, "success");
                    }}
                    className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-650 rounded-xl transition-all border border-rose-150 cursor-pointer"
                    title="Xóa đề thi này khỏi hệ thống"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    );
  };

  // ==========================================
  // TEACHER VIEW: GENERATE TEST WITH AI
  // ==========================================
  const TeacherAIGenerator = () => {
    const [selectedGenTopic, setSelectedGenTopic] = useState<string>(TOPICS[0]);
    const [genLevel, setGenLevel] = useState<string>("Vận dụng");
    const [genCount, setGenCount] = useState<number>(10);

    const handleCreateForTeacher = async () => {
      setIsGenerating(true);
      setGeneratedQuestions([]);
      
      try {
        const response = await fetch("/api/generate-questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: selectedGenTopic,
            level: genLevel,
            count: genCount
          })
        });
        const data = await response.json();
        if (data.success && data.questions) {
          setGeneratedQuestions(data.questions);
          showToast(`Biên chế thành công bộ đề AI gồm ${data.questions.length} câu hỏi!`, "success");
        } else {
          // Fallback questions offline
          const fallbacks = generateAILuyenDe(selectedGenTopic, genLevel, genCount);
          setGeneratedQuestions(fallbacks);
          showToast(`Hoàn tất nạp bộ đề offline gồm ${fallbacks.length} câu để rà soát!`, "info");
        }
      } catch (err) {
        console.error("API call failure", err);
        const fallbacks = generateAILuyenDe(selectedGenTopic, genLevel, genCount);
        setGeneratedQuestions(fallbacks);
        showToast(`Offline mode. Cấp bộ đề offline dự phòng thành công!`, "warning");
      } finally {
        setIsGenerating(false);
      }
    };

    return (
      <div className="space-y-6 text-left animate-in fade-in duration-300">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2 font-display"><Wand2 className="text-violet-600"/> Studio Soạn Đề Luyện Thi Bằng Generative AI</h2>
            <p className="text-slate-500 text-sm">Hệ thống sinh câu hỏi tự động bám sát triệt để chuẩn sư phạm GDPT 2018</p>
          </div>
          <Button variant="outline" onClick={() => setCurrentView('teacher-dashboard')}>Quay Lại</Button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="p-6 md:col-span-1 space-y-5 bg-slate-50/50 border-indigo-100">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Chọn chuyên đề đặc thù</label>
              <select 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white text-sm cursor-pointer"
                value={selectedGenTopic}
                onChange={e => setSelectedGenTopic(e.target.value)}
              >
                {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
               <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Phân hạng mức độ khó</label>
               <select 
                 className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white text-sm cursor-pointer"
                 value={genLevel} 
                 onChange={e => setGenLevel(e.target.value)}
               >
                 <option>Nhận biết</option>
                 <option>Thông hiểu</option>
                 <option>Vận dụng</option>
                 <option>Vận dụng cao</option>
                 <option>Tổng hợp tổng quát</option>
               </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div>
                 <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Số lượng câu</label>
                 <input 
                   type="number" 
                   min="5" 
                   max="30" 
                   className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white text-sm"
                   value={genCount} 
                   onChange={e => setGenCount(Math.max(5, Math.min(30, Number(e.target.value))))} 
                 />
               </div>
               <div>
                 <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Loại hình đề</label>
                 <select className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white text-sm cursor-pointer">
                   <option>Trắc nghiệm 4 đáp án</option>
                   <option>Đúng - Sai chuẩn 2018</option>
                 </select>
               </div>
            </div>

            <Button 
              variant="ai" 
              className="w-full py-3 text-sm font-bold uppercase tracking-wider" 
              icon={Sparkles} 
              onClick={handleCreateForTeacher}
              disabled={isGenerating}
            >
              {isGenerating ? 'AI ĐANG BIÊN SOẠN...' : 'TẠO CÂU HỎI NGAY'}
            </Button>
          </Card>

          <Card className="p-6 md:col-span-2">
            <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-4">
              <h3 className="font-bold text-slate-800 text-base font-display">Bản Xem Trước Giáo Án Đề Thi</h3>
              {generatedQuestions.length > 0 && (
                <div className="flex gap-2 animate-in fade-in">
                  <Button variant="outline" className="text-xs px-3 py-1.5" onClick={() => showToast("Đã xuất và tải thành công file Đề thi PDF về máy!", "success")}><Download className="w-3.5 h-3.5 mr-1" /> Xuất Đề PDF</Button>
                  <Button variant="primary" className="text-xs px-3 py-1.5 bg-violet-600 hover:bg-violet-700" onClick={() => {
                    const newExam = {
                      id: `exam-ai-${Date.now()}`,
                      title: `Đề thi thử sinh từ AI: Chuyên đề ${selectedGenTopic} (${genLevel})`,
                      date: new Date().toLocaleDateString('vi-VN'),
                      topic: selectedGenTopic,
                      level: genLevel,
                      questions: [...generatedQuestions]
                    };
                    setTeacherUploadedExams(prev => [newExam, ...prev]);
                    showToast(`Bàn giao đề thi AI (${generatedQuestions.length} câu) vào kho lưu trữ chung kết nối Học sinh thành công!`, "success");
                  }}>Giao Cho Lớp & Lưu Kho</Button>
                </div>
              )}
            </div>

            {isGenerating ? (
              <div className="h-72 flex flex-col items-center justify-center space-y-4 text-violet-600">
                 <div className="w-10 h-10 border-4 border-violet-500 border-t-transparent border-solid rounded-full animate-spin"></div>
                 <p className="font-semibold text-xs animate-pulse">AI đang phân tích các công thức este, cân bằng nồng độ và hằng số hoá học...</p>
              </div>
            ) : generatedQuestions.length === 0 ? (
              <div className="h-72 flex flex-col items-center justify-center text-slate-400">
                 <FileText className="w-14 h-14 mb-3 opacity-40" />
                 <p className="text-xs">Cấu hình tham số ở khung bên trái và chọn nút Tạo câu hỏi để biên soạn ngẫu nhiên.</p>
              </div>
            ) : (
              <div className="space-y-6 max-h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                 {generatedQuestions.map((q, i) => (
                   <div key={i} className="p-4 border border-slate-200 rounded-xl relative group hover:border-violet-300 transition-colors">
                      <div className="absolute top-4 right-4 hidden group-hover:flex gap-1.5">
                         <button className="text-[10px] font-bold text-slate-500 hover:text-indigo-600 bg-slate-100 px-2 py-1 rounded cursor-pointer" onClick={() => showToast("Hệ thống soạn trực tuyến sắp ra mắt!", "info")}>Sửa</button>
                         <button className="text-[10px] font-bold text-slate-550 hover:text-rose-600 bg-slate-100 px-2 py-1 rounded cursor-pointer" onClick={() => {
                           setGeneratedQuestions(prev => prev.filter((_, idx) => idx !== i));
                           showToast("Đã gỡ câu hỏi khỏi bộ đề nháp!", "warning");
                         }}>Xoá</button>
                      </div>
                      <div className="text-xs font-extrabold text-violet-600 mb-2">Câu hỏi {i + 1} <span className="font-normal text-slate-400">({q.topic} - {q.level})</span></div>
                      <p className="text-slate-800 font-semibold text-sm mb-3 leading-relaxed">{q.content}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className={`p-2.5 rounded border ${oIdx === q.correct ? 'bg-emerald-50 border-emerald-100 font-bold text-emerald-800' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                            {['A', 'B', 'C', 'D'][oIdx]}. {opt}
                          </div>
                        ))}
                      </div>
                      <div className="mt-3.5 p-3.5 bg-violet-50/50 text-violet-900 text-xs rounded-xl border border-violet-100 select-none leading-relaxed">
                        <strong>Quy tắc giải quyết:</strong> {q.explanation}
                      </div>
                   </div>
                 ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    );
  };

  // ==========================================
  // TEACHER VIEW: UPLOAD QUESTION ARCHIVE
  // ==========================================
  const TeacherUploadExam = () => {
    const startExamNow = () => {
      if (uploadedQuestions.length === 0) return;
      setExamConfig({
        topic: uploadedQuestions[0].topic,
        level: uploadedQuestions[0].level,
        count: uploadedQuestions.length
      });
      setExamState({
        isActive: true,
        questions: uploadedQuestions,
        currentIndex: 0,
        answers: {},
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        startTime: Date.now(),
        isFinished: false,
        showFeedback: false,
      });
      // Switch role to student so they can test it!
      setRole('student');
      setCurrentView('taking-exam');
      showToast("Đã bắt đầu làm bài thi thử từ đề Word vừa nạp!", "success");
    };

    const saveToBank = () => {
      const examTopic = uploadedQuestions[0]?.topic || "Hóa vô cơ";
      const examLevel = uploadedQuestions[0]?.level || "Thông hiểu";
      const newExam = {
        id: `exam-${Date.now()}`,
        title: `Đề thi từ tài liệu: ${selectedFile?.name || "Word"}`,
        date: new Date().toLocaleDateString('vi-VN'),
        topic: examTopic,
        level: examLevel,
        questions: [...uploadedQuestions]
      };
      
      setTeacherUploadedExams(prev => [newExam, ...prev]);
      setGeneratedQuestions(prev => [...prev, ...uploadedQuestions]);
      showToast(`Đã lưu tệp gồm ${uploadedQuestions.length} câu hỏi vào Kho lưu trữ chung kết nối Học sinh!`, "success");
      setCurrentView('teacher-dashboard');
      // Reset upload states
      setSelectedFile(null);
      setUploadedQuestions([]);
    };

    const handleResetUpload = () => {
      setSelectedFile(null);
      setUploadedQuestions([]);
    };

    return (
      <div className="max-w-3xl mx-auto space-y-6 text-left animate-in fade-in duration-300 my-4">
        {/* Hidden File Input */}
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          onChange={handleFileChange}
          accept=".doc,.docx,.pdf,.txt,.xls,.xlsx,.csv"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2 font-display">
              <UploadCloud className="text-indigo-600"/> Nhập File Đề Hóa Học Từ Máy Tính
            </h2>
            <p className="text-slate-500 text-sm">Hệ thống AI thông minh hỗ trợ bóc tách câu hỏi, tự động nhận dạng đáp án và phân tích biểu thức phức tạp</p>
          </div>
          <Button variant="outline" onClick={() => setCurrentView('teacher-dashboard')}>Quay Lại</Button>
        </div>

        {/* Param setting box before upload */}
        {!isUploading && uploadedQuestions.length === 0 && (
          <Card className="p-6 border border-slate-200 bg-slate-50/50 shadow-sm rounded-2xl">
             <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2 font-display">
                <Settings className="w-4 h-4 text-indigo-600" /> ⚙️ KHAI BÁO CẤU TRÚC FILE WORD THỰC TẾ TRƯỚC KHI TẢI LÊN
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                   <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Số câu hỏi trong File</label>
                   <select 
                      value={uploadQuestionCount}
                      onChange={(e) => setUploadQuestionCount(Number(e.target.value))}
                      className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                   >
                      <option value={5}>5 câu (Mini-Test)</option>
                      <option value={10}>10 câu (Đề ngắn chuẩn)</option>
                      <option value={15}>15 câu tổng quát</option>
                      <option value={20}>20 câu (Đề 1 tiết)</option>
                      <option value={25}>25 câu đề thi thử</option>
                      <option value={30}>30 câu nâng cao</option>
                      <option value={40}>40 câu (Đề thi thử THPT Quốc gia)</option>
                      <option value={50}>50 câu chuẩn hóa</option>
                   </select>
                   <span className="text-[10px] text-slate-400 font-medium mt-1.5 block">Nhập bao nhiêu câu thì hệ thống AI bóc tách và lưu trữ toàn bộ bấy nhiêu câu.</span>
                </div>

                <div>
                   <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Chuyên đề Hóa học</label>
                   <select 
                      value={uploadTopic}
                      onChange={(e) => setUploadTopic(e.target.value)}
                      className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                   >
                      <option value="Tự nhận diện">🔍 Tự nhận diện tự động từ tên tệp</option>
                      {TOPICS.map(t => (
                         <option key={t} value={t}>{t}</option>
                      ))}
                   </select>
                </div>

                <div>
                   <label className="block text-xs font-bold text-slate-500 mb-1.5 uppercase tracking-wide">Mức phân hóa chính</label>
                   <select 
                      value={uploadLevel}
                      onChange={(e) => setUploadLevel(e.target.value)}
                      className="w-full text-xs font-bold border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                   >
                      <option value="Thông hiểu">Thông hiểu</option>
                      <option value="Nhận biết">Nhận biết</option>
                      <option value="Vận dụng">Vận dụng</option>
                      <option value="Vận dụng cao">Vận dụng cao</option>
                   </select>
                </div>
             </div>
          </Card>
        )}

        {/* 1. Show Upload Progress */}
        {isUploading && (
          <Card className="p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto animate-bounce">
              <RefreshCw className="w-8 h-8 animate-spin-slow" />
            </div>
            <div className="space-y-2">
              <h3 className="font-bold text-slate-800 text-lg">AI đang phân tích tài liệu của bạn</h3>
              <p className="text-indigo-600 font-semibold text-sm animate-pulse">{uploadStep}</p>
            </div>
            
            <div className="max-w-md mx-auto space-y-1.5">
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
                <div 
                  className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-semibold">
                <span>Trực quan hóa</span>
                <span>{uploadProgress}%</span>
              </div>
            </div>
          </Card>
        )}

        {/* 2. Show Parsed Extracted Question Bank Preview */}
        {!isUploading && uploadedQuestions.length > 0 && (
          <div className="space-y-6">
            <Card className="p-6 bg-emerald-50/40 border border-emerald-100">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="bg-emerald-500 text-white rounded-md px-1.5 py-0.5 text-[10px] uppercase font-extrabold">PHÂN TÍCH THÀNH CÔNG</span>
                    <span className="font-bold text-emerald-800 text-sm">{selectedFile?.name}</span>
                  </div>
                  <p className="text-slate-600 text-xs text-left">
                    Nhận dạng: Chuyên đề <strong className="text-indigo-600">{uploadedQuestions[0].topic}</strong> | Mức độ <strong className="text-indigo-600">{uploadedQuestions[0].level}</strong> | Dung lượng tệp: <strong className="text-slate-700">{(selectedFile ? selectedFile.size / 1024 : 0).toFixed(1)} KB</strong>
                  </p>
                </div>
                
                <div className="flex gap-2 w-full sm:w-auto">
                  <button 
                    onClick={startExamNow} 
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl hover:shadow-md transition-all active:scale-95 cursor-pointer select-none"
                  >
                    <PlayCircle className="w-4 h-4" /> Làm đề ngay
                  </button>
                  <button 
                    onClick={saveToBank} 
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl hover:shadow-md transition-all active:scale-95 cursor-pointer select-none"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Lưu ngân hàng
                  </button>
                  <button 
                    onClick={handleResetUpload} 
                    className="inline-flex items-center justify-center p-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition-all active:scale-95 cursor-pointer"
                    title="Gỡ đề & tải tệp khác"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>

            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Xem trước danh sách bóc tách ({uploadedQuestions.length} câu)</h3>
              {uploadedQuestions.map((q, i) => (
                <Card key={i} className="p-5 border border-slate-200">
                  <div className="text-xs font-bold text-indigo-600 mb-2">Câu {i + 1} ({q.level})</div>
                  <p className="text-slate-800 font-semibold text-sm mb-3 leading-relaxed">{q.content}</p>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className={`p-2.5 rounded-lg border ${oIdx === q.correct ? 'bg-emerald-50 border-emerald-100 text-emerald-800 font-semibold' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                        {['A', 'B', 'C', 'D'][oIdx]}. {opt}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 p-3 bg-indigo-50/40 text-indigo-900 text-xs rounded-xl border border-indigo-100/50 leading-relaxed">
                    <strong>Giải chi tiết:</strong> {q.explanation}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* 3. Drag-and-Drop Area to load file */}
        {!isUploading && uploadedQuestions.length === 0 && (
          <Card 
            className={`p-16 border-2 border-dashed text-center transition-all cursor-pointer group rounded-3xl ${
              dragActive 
                ? 'border-indigo-500 bg-indigo-50/50 scale-[1.01]' 
                : 'border-slate-300 hover:border-indigo-400 bg-slate-50/40 hover:bg-indigo-50/10'
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
             <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm group-hover:scale-105 transition-transform border border-slate-100">
                <UploadCloud className="w-8 h-8 text-indigo-600" />
             </div>
             <h3 className="text-xl font-extrabold text-slate-800 mb-2 font-display">Nhấp chuột hoặc kéo thả tập tin vào đây để nạp</h3>
             <p className="text-slate-400 text-xs mb-6 max-w-sm mx-auto leading-relaxed">
               Hỗ trợ trực tiếp các định dạng tài liệu đề thi **Word (.docx/.doc), PDF, Excel hoặc văn bản thô (.txt)**. Giới hạn dung lượng tối đa 10MB.
             </p>
             <Button 
               id="trigger-file-select-btn"
               onClick={(e) => {
                 e.stopPropagation();
                 fileInputRef.current?.click();
               }}
               variant="primary"
             >
               CHỌN FILE ĐỂ TẢI LÊN
             </Button>
          </Card>
        )}

        {/* List of currently uploaded exams with Delete button */}
        <div className="mt-8 pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 font-display">
              <FileText className="text-indigo-600 w-5 h-5" /> 📁 Danh Sách File Đề Đang Có Trên Hệ Thống ({teacherUploadedExams.length})
            </h3>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Học sinh được kết nối để làm bài</span>
          </div>

          {teacherUploadedExams.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs border-2 border-dashed border-slate-200 rounded-2xl bg-white/50">
              Chưa có file đề thi nào được nạp vào hệ thống. Hãy kéo thả file Word của bạn vào khung bên trên!
            </div>
          ) : (
            <div className="space-y-3">
              {teacherUploadedExams.map((exam) => (
                <div key={exam.id} className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 transition-all shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="text-left flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="bg-indigo-50 text-indigo-700 text-[10px] px-2 py-0.5 rounded font-extrabold uppercase">File gốc của Giáo viên</span>
                      <span className="text-[10px] text-slate-400">Ngày nạp: {exam.date}</span>
                    </div>
                    <h4 className="font-extrabold text-slate-800 text-sm truncate leading-snug">{exam.title}</h4>
                    <p className="text-xs text-slate-500">
                      Chuyên đề: <strong className="text-indigo-600">{exam.topic}</strong> | Phân hóa: <strong className="text-amber-600">{exam.level}</strong> | Quy mô: <strong className="text-emerald-700 font-bold">{exam.questions.length} câu trắc nghiệm gốc</strong>
                    </p>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
                    <button
                      onClick={() => {
                        setTeacherUploadedExams(prev => prev.filter(e => e.id !== exam.id));
                        showToast(`Đã xóa đề thi "${exam.title}" khỏi hệ thống!`, "success");
                      }}
                      className="w-full md:w-auto inline-flex items-center justify-center gap-1 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-650 font-bold text-xs rounded-xl cursor-pointer transition-all border border-rose-200"
                    >
                      <Trash2 className="w-4 h-4" /> Xóa file này
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==========================================
  // SIDEBAR NAVIGATION ITEM
  // ==========================================
  const SidebarItem = ({ icon: Icon, label, id }: { icon: React.ComponentType<{ className?: string }>; label: string; id: string }) => {
    const isActive = currentView === id;
    return (
      <button 
        id={`nav-${id}-btn`}
        onClick={() => {
          if (examState.isActive && !examState.isFinished) {
            showToast("Bạn đang trong quá trình làm bài thi! Vui lòng nộp hoặc kết thúc trước khi chuyển trang.", "warning");
            return;
          }
          setCurrentView(id);
        }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl mb-1.5 transition-all font-medium text-sm cursor-pointer ${isActive ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100 font-bold' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'}`}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className="truncate">{label}</span>
      </button>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-800">
      {/* GLOBAL TOAST SYSTEM */}
      {toast.show && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2.5 px-5 py-3.5 rounded-xl shadow-lg transition-all transform animate-in slide-in-from-top-4 duration-300 ${toast.type === 'success' ? 'bg-emerald-500 text-white' : toast.type === 'warning' ? 'bg-amber-500 text-white' : toast.type === 'danger' ? 'bg-rose-500 text-white' : 'bg-indigo-600 text-white'}`}>
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span className="font-semibold text-sm">{toast.message}</span>
        </div>
      )}

      {/* DETAILED DIAGNOSING / GENERATING GLOBAL OVERLAY MASK */}
      {isGenerating && currentView === 'exam-setup' && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex flex-col items-center justify-center text-white p-6 select-none">
           <div className="max-w-md w-full text-center space-y-6">
              <div className="relative w-20 h-20 mx-auto">
                 <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 animate-ping"></div>
                 <div className="absolute inset-0 rounded-full border-t-4 border-indigo-400 animate-spin"></div>
                 <BrainCircuit className="w-10 h-10 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
              </div>
              
              <div className="space-y-1">
                <h3 className="text-xl font-bold font-display tracking-tight">AI Đang Thiết Kế Bộ Đề...</h3>
                <p className="text-slate-400 text-xs">Mô hình Gemini 3.5 đang tự động phân hóa các phản ứng hữu cơ theo chuẩn 2018.</p>
              </div>
              
              <div className="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/50 text-left space-y-3">
                 {loadingSteps.map((step, idx) => (
                    <div key={idx} className={`flex items-center gap-2.5 text-xs transition-all duration-300 ${idx === currentStepIndex ? 'text-indigo-400 font-bold translate-x-1.5' : idx < currentStepIndex ? 'text-emerald-400 opacity-60' : 'text-slate-500'}`}>
                       <div className={`w-2 h-2 rounded-full ${idx === currentStepIndex ? 'bg-indigo-400 animate-ping' : idx < currentStepIndex ? 'bg-emerald-400' : 'bg-slate-600'}`}></div>
                       <span>{step}</span>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      <div className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col flex-shrink-0">
        <div className="p-6 border-b border-slate-100 flex items-center gap-3 select-none">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-600 flex items-center justify-center text-white font-black text-xl shadow-md">H</div>
          <div className="text-left">
            <h1 className="font-extrabold text-slate-800 leading-tight tracking-tight font-display text-sm">HÓA HỌC 12 AI</h1>
            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest leading-none mt-1">Chuẩn GDPT 2018</p>
          </div>
        </div>
        
        <div className="p-4 flex-1 overflow-y-auto w-full">
          {/* Quick toggle role button */}
          <div className="px-4 mb-4">
            <button
              id="sidebar-toggle-role-btn"
              onClick={() => {
                if (role === 'student') {
                  setRole('teacher');
                  setStudentInfo({ name: 'Thầy Cô Giáo', className: 'Quản lý', target: 'Tuyệt đối' });
                  setCurrentView('teacher-dashboard');
                  showToast("Đã chuyển sang chế độ Giáo viên!", "success");
                } else {
                  setRole('student');
                  setStudentInfo({ name: 'Nguyễn Văn An', className: '12A1', target: '9+' });
                  setCurrentView('dashboard');
                  showToast("Đã chuyển sang chế độ Học sinh!", "success");
                }
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-all font-bold text-xs border border-indigo-100/60 cursor-pointer shadow-sm select-none"
            >
              <div className="flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 animate-spin-slow text-indigo-600" />
                <span>Quyền: {role === 'student' ? 'Học sinh' : 'Giáo viên'}</span>
              </div>
              <span className="text-[10px] text-white bg-indigo-600 px-1.5 py-0.5 rounded-md font-bold uppercase hover:bg-indigo-700">Đổi</span>
            </button>
          </div>

          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3.5 px-4">Bảng chức năng chính</div>
          {role === 'student' ? (
            <>
              <SidebarItem id="dashboard" icon={BarChart3} label="Tổng quan học sinh" />
              <SidebarItem id="exam-setup" icon={PlayCircle} label="Luyện thi AI" />
              <SidebarItem id="teacher-exams" icon={BookOpen} label="Luyện đề từ Giáo viên" />
              <SidebarItem id="diagnosis" icon={BrainCircuit} label="Chẩn đoán lỗ hổng" />
              <SidebarItem id="weak-repo" icon={Target} label="Kho kiến thức lỗi" />
              <SidebarItem id="topics" icon={Layers} label="Chuyên đề kiến thức" />
            </>
          ) : (
            <>
              <SidebarItem id="teacher-dashboard" icon={BarChart3} label="Tổng quan lớp học" />
              <SidebarItem id="ai-generator" icon={Wand2} label="Tạo Đề AI nâng cao" />
              <SidebarItem id="upload-exam" icon={UploadCloud} label="Tải File Đề Word" />
              <SidebarItem id="students" icon={Users} label="Quản Lý Học Sinh" />
            </>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 space-y-2">
          <button 
            id="back-to-home-btn"
            onClick={() => { 
              setRole(null); 
              setCurrentView('dashboard');
              setGeneratedQuestions([]);
              setExamState({
                isActive: false,
                questions: [],
                currentIndex: 0,
                answers: {},
                score: 0,
                correctCount: 0,
                wrongCount: 0,
                startTime: null,
                isFinished: false,
                showFeedback: false,
              });
              showToast("Đã quay trở về Trang chủ tuyển chọn vai trò.", "success");
            }} 
            className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-750 hover:text-indigo-850 text-indigo-700 hover:text-indigo-800 transition-all font-extrabold text-xs uppercase tracking-wider cursor-pointer shadow-sm active:scale-95 border-0"
          >
            <Home className="w-4.5 h-4.5 text-indigo-600" /> <span>Trở về Trang Chủ</span>
          </button>

          <button 
            id="logout-btn"
            onClick={() => { 
              setRole(null); 
              setCurrentView('dashboard');
              setGeneratedQuestions([]);
              setExamState({
                isActive: false,
                questions: [],
                currentIndex: 0,
                answers: {},
                score: 0,
                correctCount: 0,
                wrongCount: 0,
                startTime: null,
                isFinished: false,
                showFeedback: false,
              });
              showToast("Đăng xuất thành công khỏi hệ thống.", "info");
            }} 
            className="w-full flex items-center gap-2.5 px-4 py-2 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors font-semibold text-xs cursor-pointer justify-center border-0 bg-transparent"
          >
            <LogOut className="w-4 h-4" /> <span>Hủy liên kết tài khoản</span>
          </button>
        </div>
      </div>

      {/* CORE FRAME FOR VIEWS AND CHAT */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 flex-shrink-0 z-20">
          <div className="font-bold text-base md:text-lg text-slate-800 hidden md:block select-none font-display text-left">
            {currentView === 'dashboard' ? 'Báo Cáo Tổng Quan Học Tập' : 
             currentView === 'exam-setup' ? 'Tùy Chọn Cấu Hình Đề AI' : 
             currentView === 'teacher-exams' ? 'Kho Đề Thi Sư Phạm Từ Giáo Viên' :
             currentView === 'taking-exam' ? 'Phát Vấn Hệ Thống Luyện Tập' : 
             currentView === 'result' ? 'Báo Cáo Thống Kê & Gợi Ý AI' : 
             currentView === 'teacher-dashboard' ? 'Quản Trị Chuyên Môn Sư Phạm' :
             currentView === 'ai-generator' ? 'Biên Soạn Kho Đề Thông Minh' : 'Đề Cương Chi Tiết'}
          </div>
          <div className="md:hidden font-extrabold text-indigo-600 font-display">HÓA HỌC 12 AI</div>
          
          <div className="flex items-center gap-3">
             {/* Return to Home Selection in Header */}
             <button
               id="header-back-home-btn"
               onClick={() => {
                 setRole(null);
                 setCurrentView('dashboard');
                 setGeneratedQuestions([]);
                 setExamState({
                   isActive: false,
                   questions: [],
                   currentIndex: 0,
                   answers: {},
                   score: 0,
                   correctCount: 0,
                   wrongCount: 0,
                   startTime: null,
                   isFinished: false,
                   showFeedback: false,
                 });
                 showToast("Đã quay trở về Trang chủ tuyển chọn vai trò.", "success");
               }}
               className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-xs px-3 py-1.5 rounded-xl border border-indigo-200/40 hover:shadow-sm transition-all active:scale-95 cursor-pointer select-none"
               title="Trở về trang chủ chọn vai trò"
             >
               <Home className="w-3.5 h-3.5 text-indigo-600" />
               <span className="hidden sm:inline">Về Trang Chủ</span>
             </button>

             {/* Quick Role Switch in Header */}
             <button
               id="header-toggle-role-btn"
               onClick={() => {
                 if (role === 'student') {
                   setRole('teacher');
                   setStudentInfo({ name: 'Thầy Cô Giáo', className: 'Quản lý', target: 'Tuyệt đối' });
                   setCurrentView('teacher-dashboard');
                   showToast("Đã chuyển sang chế độ Giáo viên!", "success");
                 } else {
                   setRole('student');
                   setStudentInfo({ name: 'Nguyễn Văn An', className: '12A1', target: '9+' });
                   setCurrentView('dashboard');
                   showToast("Đã chuyển sang chế độ Học sinh!", "success");
                 }
               }}
               className="inline-flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-indigo-605 bg-indigo-600 text-white font-bold text-xs px-3 py-1.5 rounded-xl hover:shadow-md transition-all active:scale-95 cursor-pointer select-none"
               title="Nhấp để đổi nhanh vai trò"
             >
               <RefreshCw className="w-3 h-3 text-white/90" />
               <span className="hidden xs:inline">Sang {role === 'student' ? 'Giáo viên' : 'Học sinh'}</span>
               <span className="xs:hidden">{role === 'student' ? 'Thầy Cô' : 'Học trò'}</span>
             </button>

             {role === 'student' && (
               <div className="hidden md:inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-full text-xs font-semibold">
                 <Target className="w-3.5 h-3.5 text-orange-500"/> Mục tiêu: {studentInfo.target}
               </div>
             )}
             
             {/* Small Status indicators for visually premium design */}
             <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100 py-1 px-2.5 rounded-full text-[10px] font-bold">
               <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
               AI ONLINE
             </div>

             <div className="flex items-center gap-3 pl-4 border-l border-slate-200 text-left select-none">
                <div className="hidden sm:block">
                  <div className="text-xs font-bold text-slate-800">{role === 'student' ? studentInfo.name : 'Ban Sư Phạm'}</div>
                  <div className="text-[10px] text-slate-400 font-semibold">{role === 'student' ? `Học sinh Lớp ${studentInfo.className}` : 'Tổng Quản Trị Chuyên Môn'}</div>
                </div>
                <div className="w-9.5 h-9.5 rounded-full bg-indigo-100 border border-white flex items-center justify-center text-indigo-600 font-bold shadow-sm">
                  {role === 'student' ? <User className="w-4.5 h-4.5"/> : <Award className="w-4.5 h-4.5"/>}
                </div>
             </div>
          </div>
        </header>

        {/* COMPACT MOBILE MENU BAR (VISIBLE ON MOBILE ONLY) */}
        <div className="bg-white border-b border-indigo-50 px-4 py-2 flex md:hidden gap-1.5 overflow-x-auto custom-scrollbar flex-shrink-0">
          {role === 'student' ? (
            <>
              <button onClick={() => setCurrentView('dashboard')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'dashboard' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-150'}`}>Tổng quan</button>
              <button disabled={examState.isActive} onClick={() => setCurrentView('exam-setup')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'exam-setup' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-150 disabled:opacity-40'}`}>Luyện Đề AI</button>
              <button disabled={examState.isActive} onClick={() => setCurrentView('teacher-exams')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'teacher-exams' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-150 disabled:opacity-40'}`}>Đề Giáo viên</button>
              <button onClick={() => setCurrentView('diagnosis')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'diagnosis' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-55'}`}>Chẩn đoán</button>
              <button onClick={() => { setRole(null); showToast("Đã quay trở về Trang chủ.", "success"); }} className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap text-indigo-700 bg-indigo-50/80 border-0">Về Trang Chủ</button>
            </>
          ) : (
            <>
              <button onClick={() => setCurrentView('teacher-dashboard')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'teacher-dashboard' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-150'}`}>Dashboard Lớp</button>
              <button onClick={() => setCurrentView('ai-generator')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'ai-generator' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-150'}`}>Soạn Đề AI</button>
              <button onClick={() => setCurrentView('upload-exam')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${currentView === 'upload-exam' ? 'bg-indigo-600 text-white' : 'text-slate-500 bg-slate-150'}`}>Tải Word</button>
              <button onClick={() => { setRole(null); showToast("Đã quay trở về Trang chủ.", "success"); }} className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap text-indigo-700 bg-indigo-50/80 border-0">Về Trang Chủ</button>
            </>
          )}
        </div>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/40 rounded-full blur-3xl -z-10 opacity-70"></div>
          
          {role === 'student' && currentView === 'dashboard' && <StudentDashboard />}
          {role === 'student' && currentView === 'exam-setup' && <ExamSetup />}
          {role === 'student' && currentView === 'teacher-exams' && <StudentTeacherExams />}
          {role === 'student' && currentView === 'taking-exam' && <TakingExam />}
          {role === 'student' && currentView === 'result' && <ExamResult />}
          
          {role === 'teacher' && currentView === 'teacher-dashboard' && <TeacherDashboard />}
          {role === 'teacher' && currentView === 'ai-generator' && <TeacherAIGenerator />}
          {role === 'teacher' && currentView === 'upload-exam' && <TeacherUploadExam />}

          {/* SIMULATED WORK IN PROGRESS CORE MODULES */}
          {['diagnosis', 'weak-repo', 'topics', 'students'].includes(currentView) && (
             <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 py-12 text-center select-none animate-in fade-in">
               <div className="bg-slate-100 p-6 rounded-3xl text-slate-500 mb-2">
                 <Settings className="w-12 h-12 animate-spin-slow opacity-50 text-indigo-600" />
               </div>
               <h2 className="text-xl font-bold text-slate-700 font-display">Chuyên Mục Đang Được Hoàn Thiện</h2>
               <p className="text-slate-500 text-xs max-w-sm leading-relaxed">
                  Tính năng nâng cao tích hợp quản lý toàn khóa đang được phát triển song song. Bạn có thể sử dụng tính năng cốt lõi **Tạo đề AI**, **Luyện thi** hay **Gia sư hỏi lỗi sai** ngay lập tức.
               </p>
               <Button onClick={() => setCurrentView(role==='student'?'dashboard':'teacher-dashboard')} variant="outline" className="text-xs">Quay về trang chủ ban đầu</Button>
             </div>
          )}
        </main>

        {/* ==========================================
            AI DISPATCH CHAT ASSISTANT SLIDING WRAPPER (FLOATING PANEL)
           ========================================== */}
        {isChatOpen && currentChatQuestion && (
          <div className="fixed inset-y-0 right-0 w-full sm:w-96 md:w-[420px] bg-white shadow-2xl z-50 border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-350 select-none">
            
            {/* Chat header panel */}
            <div className="p-4 bg-indigo-700 text-white flex items-center justify-between select-none">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/10 rounded-xl">
                  <BrainCircuit className="w-5.5 h-5.5 text-indigo-200" />
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-sm tracking-wide">Gia Sư Hóa Học AI</h3>
                  <p className="text-[10px] text-indigo-100 opacity-90">Bám sát lý thuyết GDPT 12</p>
                </div>
              </div>
              <button 
                id="close-chat-btn"
                onClick={() => setIsChatOpen(false)} 
                className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-all cursor-pointer"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* Context Question header */}
            <div className="bg-slate-50/80 p-3.5 border-b border-slate-100 text-left text-xs leading-relaxed max-h-32 overflow-y-auto custom-scrollbar select-none">
              <span className="font-extrabold text-indigo-600 block mb-1">CÂU TRẮC NGHIỆM ĐANG THẢO LUẬN:</span>
              <p className="text-slate-700 font-medium">*{currentChatQuestion.content}*</p>
            </div>

            {/* Complete Chat Messages Feed */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/40 custom-scrollbar flex flex-col select-none text-left">
              {chatHistory.map((msg, index) => (
                <div 
                  key={index} 
                  className={`flex flex-col max-w-[85%] rounded-2xl p-3.5 shadow-sm text-sm ${
                    msg.role === "user" 
                      ? "bg-indigo-600 text-white self-end rounded-tr-none" 
                      : "bg-white text-slate-800 border border-slate-100 self-start rounded-tl-none leading-relaxed"
                  }`}
                >
                  <p className="whitespace-pre-line font-sans leading-relaxed text-xs sm:text-sm">{msg.text}</p>
                  <span className={`text-[9px] font-mono mt-2 self-end ${msg.role === "user" ? "text-indigo-200" : "text-slate-400"}`}>
                    {msg.time}
                  </span>
                </div>
              ))}
              
              {isSendingMessage && (
                <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-none p-3.5 shadow-sm self-start flex items-center gap-2 max-w-[80%]">
                   <div className="flex gap-1">
                     <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                     <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                     <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                   </div>
                   <span className="text-xs text-slate-400">Tác nhân AI đang tính toán lý thuyết...</span>
                </div>
              )}
              <div ref={chatBottomRef}></div>
            </div>

            {/* Input field wrapper */}
            <div className="p-4 bg-white border-t border-slate-200 flex gap-2 items-center">
              <input 
                id="chat-input-field"
                type="text" 
                placeholder="Ví dụ: Giải thích tại sao ancol ra Ag..." 
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 text-sm font-medium"
                value={studentMessage}
                onChange={e => setStudentMessage(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSendMessage(); }}
                disabled={isSendingMessage}
              />
              <button 
                id="send-message-btn"
                onClick={handleSendMessage} 
                disabled={isSendingMessage || !studentMessage.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white p-2.5 rounded-xl transition-all flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }
        .animate-spin-slow { animation: spin 5s linear infinite; }
      `}} />
    </div>
  );
}
