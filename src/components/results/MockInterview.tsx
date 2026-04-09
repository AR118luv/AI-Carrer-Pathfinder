import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare, Send, Play, RefreshCw, Zap,
  CheckCircle, XCircle, AlertCircle, ChevronRight, BarChart2
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';

interface MockInterviewProps {
  jobTitle: string;
  missingSkills: string[];
}

interface FeedbackData {
  star_score: number;
  star_breakdown: Record<string, boolean>;
  clarity_score: number;
  filler_words: string[];
  word_count: number;
  feedback: string[];
}

interface ChatMessage {
  role: 'ai' | 'user';
  content: string;
  feedback?: FeedbackData;
  questionType?: string;
  tip?: string;
}

interface FinalSummary {
  average_star_score: number;
  total_questions: number;
  message: string;
}

const TYPE_COLOR: Record<string, string> = {
  Technical: 'bg-orange-100 text-orange-700',
  Behavioral: 'bg-emerald-100 text-emerald-700',
  Cultural: 'bg-purple-100 text-purple-700',
};

const FeedbackPanel: React.FC<{ feedback: FeedbackData }> = ({ feedback }) => {
  const starItems = Object.entries(feedback.star_breakdown);
  return (
    <div className="mt-3 p-3 bg-white rounded-xl border border-gray-100 shadow-sm space-y-3">
      {/* STAR breakdown */}
      <div>
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">STAR Analysis</p>
        <div className="grid grid-cols-2 gap-1.5">
          {starItems.map(([label, hit]) => (
            <div key={label} className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg ${hit ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
              {hit ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Scores row */}
      <div className="flex gap-4">
        <div className="flex-1 bg-violet-50 rounded-lg p-2 text-center">
          <div className="text-lg font-bold text-violet-700">{feedback.star_score}%</div>
          <div className="text-[10px] text-gray-500 uppercase font-semibold">STAR Score</div>
        </div>
        <div className="flex-1 bg-blue-50 rounded-lg p-2 text-center">
          <div className="text-lg font-bold text-blue-700">{feedback.clarity_score}<span className="text-sm">/10</span></div>
          <div className="text-[10px] text-gray-500 uppercase font-semibold">Clarity</div>
        </div>
        <div className="flex-1 bg-gray-50 rounded-lg p-2 text-center">
          <div className="text-lg font-bold text-gray-700">{feedback.word_count}</div>
          <div className="text-[10px] text-gray-500 uppercase font-semibold">Words</div>
        </div>
      </div>

      {/* Filler words */}
      {feedback.filler_words.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-xs text-amber-600 font-medium">Fillers detected:</span>
          {feedback.filler_words.map(w => (
            <span key={w} className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full">"{w}"</span>
          ))}
        </div>
      )}

      {/* Feedback messages */}
      <div className="space-y-1.5">
        {feedback.feedback.map((msg, i) => (
          <div key={i} className="flex items-start gap-2 text-xs text-gray-600">
            <AlertCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
            <span>{msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const MockInterview: React.FC<MockInterviewProps> = ({ jobTitle, missingSkills }) => {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<{ text: string; type: string; tip: string; number: number; total: number } | null>(null);
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [finalSummary, setFinalSummary] = useState<FinalSummary | null>(null);
  const [started, setStarted] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const startInterview = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:8000/api/v1/mock-interview/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_title: jobTitle, missing_skills: missingSkills }),
      });
      const data = await res.json();
      setSessionId(data.session_id);
      setCurrentQuestion({ text: data.question, type: data.question_type, tip: data.tip, number: data.question_number, total: data.total_questions });
      setMessages([{ role: 'ai', content: data.question, questionType: data.question_type, tip: data.tip }]);
      setStarted(true);
    } catch {
      // fallback
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!userInput.trim() || !sessionId) return;
    const userMsg = userInput.trim();
    setUserInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);
    setShowTip(false);

    try {
      const res = await fetch('http://localhost:8000/api/v1/mock-interview/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, answer: userMsg }),
      });
      const data = await res.json();

      // First append feedback to the user's last message
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], feedback: data.feedback };
        return updated;
      });

      if (data.is_complete) {
        setFinalSummary(data.final_summary);
        setCurrentQuestion(null);
      } else {
        setCurrentQuestion({
          text: data.question,
          type: data.question_type,
          tip: data.tip,
          number: data.question_number,
          total: data.total_questions,
        });
        setMessages(prev => [...prev, { role: 'ai', content: data.question, questionType: data.question_type, tip: data.tip }]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submitAnswer();
  };

  // ── Landing screen ──
  if (!started) {
    return (
      <Card className="p-8 border-0 bg-gradient-to-br from-blue-600 to-violet-700 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute -top-8 -right-8 opacity-10">
          <MessageSquare className="w-48 h-48" />
        </div>
        <div className="relative z-10 text-center">
          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
            <Play className="w-10 h-10 text-white fill-white" />
          </div>
          <h3 className="text-3xl font-bold mb-3">AI Mock Interview</h3>
          <p className="text-blue-100 mb-4 max-w-lg mx-auto text-base">
            Practice for your <strong>{jobTitle}</strong> role. Answer 5 tailored questions, then get instant feedback on STAR compliance, clarity, and delivery.
          </p>
          <ul className="flex flex-wrap justify-center gap-3 mb-8 text-sm text-blue-100">
            {['STAR Method Scoring', 'Clarity Analysis', 'Filler Word Detection', 'Per-question Feedback'].map(f => (
              <li key={f} className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-blue-200" />{f}</li>
            ))}
          </ul>
          <Button
            onClick={startInterview}
            disabled={loading}
            className="bg-white text-blue-600 hover:bg-blue-50 px-10 py-4 text-lg font-bold rounded-2xl shadow-xl transform hover:scale-105 transition-all duration-200"
          >
            {loading ? <RefreshCw className="w-5 h-5 animate-spin mr-2" /> : <Zap className="w-5 h-5 mr-2 fill-blue-600" />}
            Start Session
          </Button>
          <p className="mt-4 text-blue-200 text-xs">5 questions · Real-time feedback · No sign-up required</p>
        </div>
      </Card>
    );
  }

  // ── Final summary screen ──
  if (finalSummary) {
    const score = finalSummary.average_star_score;
    return (
      <Card className="p-8 border-0 bg-white shadow-xl border-t-4 border-violet-600">
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full mb-4 ${score >= 75 ? 'bg-emerald-100' : score >= 50 ? 'bg-amber-100' : 'bg-red-100'}`}>
            <BarChart2 className={`w-12 h-12 ${score >= 75 ? 'text-emerald-600' : score >= 50 ? 'text-amber-600' : 'text-red-600'}`} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Interview Complete!</h3>
          <p className="text-gray-500">{finalSummary.message}</p>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-violet-50 rounded-xl p-4 text-center">
            <div className="text-4xl font-bold text-violet-700">{score}%</div>
            <div className="text-sm text-gray-500 mt-1">Avg. STAR Score</div>
          </div>
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <div className="text-4xl font-bold text-blue-700">{finalSummary.total_questions}</div>
            <div className="text-sm text-gray-500 mt-1">Questions Answered</div>
          </div>
        </div>
        <div className="space-y-3 mb-8 max-h-64 overflow-y-auto">
          {messages.filter(m => m.role === 'user' && m.feedback).map((m, i) => (
            <div key={i} className="p-3 bg-gray-50 rounded-lg">
              <p className="text-xs font-bold text-gray-500 uppercase mb-1">Q{i + 1} — STAR: {m.feedback!.star_score}% · Clarity: {m.feedback!.clarity_score}/10</p>
              <p className="text-sm text-gray-600 line-clamp-2">{m.content}</p>
            </div>
          ))}
        </div>
        <Button onClick={() => { setStarted(false); setMessages([]); setFinalSummary(null); setSessionId(null); }}
          className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold py-3">
          <RefreshCw className="w-4 h-4 mr-2" /> Restart Interview
        </Button>
      </Card>
    );
  }

  // ── Chat UI ──
  return (
    <Card className="border-0 bg-white shadow-xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-violet-700 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-white/20 rounded-lg"><MessageSquare className="w-5 h-5 text-white" /></div>
          <div>
            <p className="text-white font-bold text-sm">{jobTitle} — Mock Interview</p>
            {currentQuestion && (
              <p className="text-blue-200 text-xs">Question {currentQuestion.number} of {currentQuestion.total}</p>
            )}
          </div>
        </div>
        {currentQuestion && (
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${TYPE_COLOR[currentQuestion.type] ?? 'bg-gray-100 text-gray-700'}`}>
            {currentQuestion.type}
          </span>
        )}
      </div>

      {/* Progress bar */}
      {currentQuestion && (
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-500"
            style={{ width: `${((currentQuestion.number - 1) / currentQuestion.total) * 100}%` }}
          />
        </div>
      )}

      {/* Messages */}
      <div className="h-80 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] ${msg.role === 'user' ? '' : ''}`}>
              {msg.role === 'ai' && (
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
                    <Zap className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-xs font-semibold text-gray-500">AI Interviewer</span>
                  {msg.questionType && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${TYPE_COLOR[msg.questionType] ?? 'bg-gray-100 text-gray-600'}`}>
                      {msg.questionType}
                    </span>
                  )}
                </div>
              )}
              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'ai'
                  ? 'bg-white border border-gray-100 shadow-sm text-gray-800 rounded-tl-sm'
                  : 'bg-gradient-to-br from-blue-600 to-violet-700 text-white rounded-tr-sm'
              }`}>
                {msg.content}
              </div>
              {/* Tip */}
              {msg.role === 'ai' && msg.tip && showTip && i === messages.length - 1 && (
                <div className="mt-2 text-xs bg-amber-50 border border-amber-200 text-amber-700 px-3 py-2 rounded-lg flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  <span>{msg.tip}</span>
                </div>
              )}
              {/* Feedback */}
              {msg.role === 'user' && msg.feedback && (
                <FeedbackPanel feedback={msg.feedback} />
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-100 shadow-sm px-4 py-3 rounded-2xl rounded-tl-sm">
              <div className="flex gap-1.5">
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input area */}
      {currentQuestion && (
        <div className="p-4 bg-white border-t border-gray-100">
          <div className="flex gap-2 mb-2">
            <button
              onClick={() => setShowTip(!showTip)}
              className="text-xs text-blue-600 hover:underline font-medium"
            >
              {showTip ? 'Hide tip' : 'Show tip'}
            </button>
            <span className="text-gray-300">·</span>
            <span className="text-xs text-gray-400">Ctrl+Enter to send</span>
          </div>
          <div className="flex gap-2">
            <textarea
              value={userInput}
              onChange={e => setUserInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your answer here… (aim for 100-250 words)"
              rows={3}
              className="flex-1 resize-none border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all"
            />
            <Button
              onClick={submitAnswer}
              disabled={loading || !userInput.trim()}
              className="self-end bg-gradient-to-br from-blue-600 to-violet-700 hover:from-blue-700 hover:to-violet-800 text-white px-4 py-2.5 rounded-xl"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

export default MockInterview;
