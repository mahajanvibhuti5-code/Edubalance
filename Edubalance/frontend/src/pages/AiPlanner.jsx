import { useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import { Sparkles, Calendar as CalendarIcon, Clock } from 'lucide-react';

const AiPlanner = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const examContext = location.state?.examContext;
  
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // We should ideally fetch the last generated plan from a new endpoint 
  // but for now we'll allow generating a new one.

  const generateSchedule = async () => {
    setLoading(true);
    setError(null);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const res = await axios.post('http://localhost:5000/api/ai/schedule', {
        dailyStudyHours: user.dailyStudyHours || 4,
        examContext: examContext ? { title: examContext.title, syllabus: examContext.syllabus, examDate: examContext.examDate } : null
      }, config);
      
      setSchedule(res.data.schedule);
    } catch (err) {
      console.error(err);
      const serverMsg = err.response?.data?.error || err.response?.data?.message || 'Error generating schedule. Check API key limit.';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="heading" style={{ fontSize: '2rem' }}>
            {examContext ? `AI Exam Prep: ${examContext.title}` : 'AI Study Planner'}
          </h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            {examContext ? 'Gemini-powered targeted revision schedule.' : 'Gemini-powered dynamic weekly and backlog scheduler.'}
          </p>
        </div>
        <button 
          onClick={generateSchedule} 
          disabled={loading}
          className="btn btn-primary"
          style={{ background: 'linear-gradient(135deg, #a855f7, var(--primary))', boxShadow: '0 4px 14px 0 rgba(168, 85, 247, 0.39)' }}
        >
          {loading ? 'Generating Magic...' : <><Sparkles size={18} /> Generate Plan</>}
        </button>
      </header>

      {error && (
        <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderRadius: '0.5rem', marginBottom: '2rem' }}>
          {error}
        </div>
      )}

      {loading && (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ display: 'inline-block', animation: 'spin 2s linear infinite', color: '#a855f7', marginBottom: '1rem' }}>
            <Sparkles size={48} />
          </div>
          <h3 className="heading">Analyzing Workload...</h3>
          <p style={{ color: 'var(--text-secondary)' }}>
            {examContext ? `Gemini is curating a study plan based on your ${examContext.title} syllabus.` : 'Gemini is reviewing your pending assignments and backlogs to craft the optimal personalized schedule.'}
          </p>
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {!loading && !schedule && (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          <CalendarIcon size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
          <p>No study plan generated yet.</p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>Click "Generate Plan" to let AI balance your assignments and backlog subjects.</p>
        </div>
      )}

      {!loading && schedule && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {schedule.map((dayPlan, index) => (
            <div key={index} className="glass-panel animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                <div style={{ background: 'rgba(168, 85, 247, 0.1)', color: '#a855f7', padding: '0.5rem', borderRadius: '0.5rem' }}>
                  <CalendarIcon size={20} />
                </div>
                <h3 className="heading" style={{ fontSize: '1.25rem' }}>{dayPlan.day}</h3>
              </div>
              
              <div style={{ display: 'grid', gap: '1rem' }}>
                {dayPlan.tasks && dayPlan.tasks.length > 0 ? (
                  dayPlan.tasks.map((task, tIndex) => (
                    <div key={tIndex} style={{ 
                      display: 'flex', alignItems: 'flex-start', gap: '1rem', 
                      padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '0.5rem' 
                    }}>
                      <div style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '140px' }}>
                        <Clock size={16} /> <span style={{ fontSize: '0.875rem' }}>{task.timeRange}</span>
                      </div>
                      <div>
                        {task.subject && (
                          <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: 'var(--primary-light)', color: 'var(--primary-hover)', borderRadius: '1rem', display: 'inline-block', marginBottom: '0.5rem', fontWeight: 600 }}>
                            {task.subject}
                          </span>
                        )}
                        <p style={{ fontWeight: 500 }}>{task.description}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p style={{ color: 'var(--text-secondary)', padding: '1rem' }}>Rest day / No tasks scheduled.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AiPlanner;
