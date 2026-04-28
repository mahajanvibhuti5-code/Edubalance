import { useState, useContext, useRef, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Send, Bot, User as UserIcon, Paperclip, FileText, X } from 'lucide-react';

const ChatAssistant = () => {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([
    { role: 'assistant', text: `Hi ${user?.name.split(' ')[0]}! I'm your AI Academic Assistant. Need help planning a tricky assignment or optimizing your revision for a backlog subject?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pdfContext, setPdfContext] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      
      // Pass a simplified context history
      const contextHistory = messages.slice(-4).map(m => ({
        role: m.role,
        content: m.text
      }));

      // In case we have a PDF loaded, inject it at the beginning of the context string
      let payloadMessage = userMsg;
      if (pdfContext) {
        payloadMessage = `[CONTEXT: The student has uploaded a document named "${pdfName}". Here is the raw extracted text from it:\n"""\n${pdfContext}\n"""\n--- END OF CONTEXT ---]\n\nStudent Question: ${userMsg}`;
      }

      const res = await axios.post('http://localhost:5000/api/ai/chat', {
        message: payloadMessage,
        contextHistory
      }, config);

      setMessages(prev => [...prev, { role: 'assistant', text: res.data.reply }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, I encountered an error connecting to the AI service.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadingPdf(true);
    setPdfName(file.name);
    
    const formData = new FormData();
    formData.append('pdf', file);
    
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const res = await axios.post('http://localhost:5000/api/ai/upload-pdf', formData, config);
      
      setPdfContext(res.data.pdfContext);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        text: `I have read the document **${file.name}**.\n\n*Summary:*\n${res.data.summary}` 
      }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', text: 'Sorry, there was an error processing the PDF document.' }]);
      setPdfName('');
    } finally {
      setUploadingPdf(false);
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="animate-fade-in" style={{ height: 'calc(100vh - 4rem)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ marginBottom: '1.5rem' }}>
        <h1 className="heading" style={{ fontSize: '2rem' }}>Study Assistant</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Chat with Gemini AI for instant study tips and strategy.</p>
      </header>

      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        {/* Messages Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: '1rem',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row'
            }}>
              <div style={{ 
                minWidth: '40px', 
                height: '40px', 
                borderRadius: '50%', 
                background: msg.role === 'user' ? 'var(--primary)' : 'linear-gradient(135deg, #a855f7, #ec4899)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white'
              }}>
                {msg.role === 'user' ? <UserIcon size={20} /> : <Bot size={20} />}
              </div>
              <div style={{
                background: msg.role === 'user' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                border: msg.role === 'user' ? '1px solid rgba(99, 102, 241, 0.2)' : '1px solid var(--border-light)',
                padding: '1rem 1.25rem',
                borderRadius: '1rem',
                borderTopRightRadius: msg.role === 'user' ? 0 : '1rem',
                borderTopLeftRadius: msg.role === 'assistant' ? 0 : '1rem',
                maxWidth: '75%',
                lineHeight: 1.6
              }}>
                {/* Simple markdown parsing for bold text */}
                <p dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>') }} />
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
              <div style={{ minWidth: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #a855f7, #ec4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                 <Bot size={20} />
              </div>
              <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '1rem', display: 'flex', gap: '0.4rem' }}>
                <span className="dot animate-bounce" style={{width: 8, height: 8, background: 'var(--text-secondary)', borderRadius: '50%', animationDuration: '0.6s' }}></span>
                <span className="dot animate-bounce" style={{width: 8, height: 8, background: 'var(--text-secondary)', borderRadius: '50%', animationDuration: '0.6s', animationDelay: '0.2s' }}></span>
                <span className="dot animate-bounce" style={{width: 8, height: 8, background: 'var(--text-secondary)', borderRadius: '50%', animationDuration: '0.6s', animationDelay: '0.4s' }}></span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '1.5rem', borderTop: '1px solid var(--glass-border)' }}>
          {/* PDF Attachment Preview */}
          {pdfName && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', background: 'rgba(99, 102, 241, 0.1)', border: '1px solid var(--primary)', padding: '0.5rem 1rem', borderRadius: '0.5rem', width: 'fit-content' }}>
              <FileText size={16} color="var(--primary)" />
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{pdfName}</span>
              <button type="button" onClick={() => { setPdfContext(''); setPdfName(''); }} style={{ color: 'var(--text-secondary)', marginLeft: '1rem' }} onMouseOver={e => e.currentTarget.style.color='var(--danger)'} onMouseOut={e => e.currentTarget.style.color='var(--text-secondary)'}>
                <X size={16} />
              </button>
            </div>
          )}
          
          <form onSubmit={handleSend} style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {/* Hidden File Input */}
            <input 
              type="file" 
              accept=".pdf" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              onChange={handleFileUpload} 
            />
            
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              disabled={loading || uploadingPdf}
              style={{ background: 'transparent', color: 'var(--text-secondary)', padding: '0.5rem' }}
              onMouseOver={e => e.currentTarget.style.color='var(--primary)'}
              onMouseOut={e => e.currentTarget.style.color='var(--text-secondary)'}
            >
               <Paperclip size={24} />
            </button>

            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={uploadingPdf ? "Reading PDF..." : "Ask about study strategies, topic priorities..."}
              disabled={uploadingPdf}
              style={{ flex: 1, borderRadius: '2rem', padding: '1rem 1.5rem', background: 'var(--surface)' }}
            />
            <button 
              type="submit" 
              disabled={!input.trim() || loading || uploadingPdf}
              className="btn btn-primary"
              style={{ borderRadius: '50%', width: '3.5rem', height: '3.5rem', padding: 0 }}
            >
              {uploadingPdf ? <span className="dot animate-bounce" style={{width: 4, height: 4, background: 'white', borderRadius: '50%', animationDuration: '0.6s' }}></span> : <Send size={20} style={{ marginLeft: '-2px' }}/>}
            </button>
          </form>
        </div>
      </div>
      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .animate-bounce { animation: bounce infinite; }
      `}</style>
    </div>
  );
};

export default ChatAssistant;
