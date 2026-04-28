import { useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import Heatmap from '../components/Heatmap';
import TodaysFocus from '../components/TodaysFocus';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Plus, CheckCircle, Clock, BookOpen, AlertCircle, Edit2, Trash2, Calendar as CalendarIcon, FileWarning, Timer, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState('assignments'); // 'assignments' or 'exams'
  
  // Modal states
  const [showAddAssignment, setShowAddAssignment] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [showAddExam, setShowAddExam] = useState(false);
  const [activePomodoroExam, setActivePomodoroExam] = useState(null);
  const [pomodoroTimeLeft, setPomodoroTimeLeft] = useState(25 * 60); // 25 mins in seconds
  const [isPomodoroActive, setIsPomodoroActive] = useState(false);
  
  // Forms
  const [subjectForm, setSubjectForm] = useState({ name: '', isBacklog: false });
  const [assignmentForm, setAssignmentForm] = useState({ 
    subjectId: '', title: '', deadline: '', estimatedHours: 2 
  });
  const [examForm, setExamForm] = useState({
    subjectId: '', title: '', examDate: '', syllabus: '', confidenceLevel: 'Needs Review', studiedHours: 0
  });

  const fetchData = async () => {
    try {
      const config = {
        headers: { Authorization: `Bearer ${user.token}` }
      };
      const [assRes, subRes, examRes] = await Promise.all([
        axios.get('http://localhost:5000/api/assignments', config),
        axios.get('http://localhost:5000/api/subjects', config),
        axios.get('http://localhost:5000/api/exams', config)
      ]);
      setAssignments(assRes.data);
      setSubjects(subRes.data);
      setExams(examRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Pomodoro Timer Logic
  useEffect(() => {
    let interval = null;
    if (isPomodoroActive && pomodoroTimeLeft > 0) {
      interval = setInterval(() => {
        setPomodoroTimeLeft(time => time - 1);
      }, 1000);
    } else if (pomodoroTimeLeft === 0 && isPomodoroActive) {
      clearInterval(interval);
      setIsPomodoroActive(false);
      handlePomodoroComplete();
    }
    return () => clearInterval(interval);
  }, [isPomodoroActive, pomodoroTimeLeft]);

  const handlePomodoroComplete = async () => {
    if (!activePomodoroExam) return;
    
    // Calculate the increment (25 mins as a fraction of an hour, ~0.42 hrs. We can round to 0.5 for simplicity)
    const hoursIncrement = 0.5; 
    const updatedHours = (activePomodoroExam.studiedHours || 0) + hoursIncrement;
    
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.put(`http://localhost:5000/api/exams/${activePomodoroExam._id}`, { studiedHours: updatedHours }, config);
      setActivePomodoroExam(null); // Close modal
      setPomodoroTimeLeft(25 * 60); // Reset timer
      fetchData(); // Refresh UI
    } catch (error) {
      console.error(error);
    }
  };

  const openPomodoro = (exam) => {
    setActivePomodoroExam(exam);
    setPomodoroTimeLeft(25 * 60);
    setIsPomodoroActive(false);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('http://localhost:5000/api/subjects', subjectForm, config);
      setShowAddSubject(false);
      setSubjectForm({ name: '', isBacklog: false });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddAssignment = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      
      if (assignmentForm.id) {
        // Update existing
        await axios.put(`http://localhost:5000/api/assignments/${assignmentForm.id}`, assignmentForm, config);
      } else {
        // Create new
        await axios.post('http://localhost:5000/api/assignments', assignmentForm, config);
      }
      
      setShowAddAssignment(false);
      setAssignmentForm({ id: null, subjectId: '', title: '', deadline: '', estimatedHours: 2 });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleStatusToggle = async (id, currentStatus) => {
    try {
      const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.put(`http://localhost:5000/api/assignments/${id}`, { status: newStatus }, config);
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditAssignment = (assignment) => {
    setAssignmentForm({
      id: assignment._id,
      subjectId: assignment.subjectId?._id || '',
      title: assignment.title,
      deadline: assignment.deadline.split('T')[0],
      estimatedHours: assignment.estimatedHours
    });
    setShowAddAssignment(true);
  };

  const handleDeleteAssignment = async (id) => {
    if (window.confirm('Are you sure you want to delete this assignment?')) {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        await axios.delete(`http://localhost:5000/api/assignments/${id}`, config);
        fetchData();
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleAddExam = async (e) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      
      if (examForm.id) {
        await axios.put(`http://localhost:5000/api/exams/${examForm.id}`, examForm, config);
      } else {
        await axios.post('http://localhost:5000/api/exams', examForm, config);
      }
      
      setShowAddExam(false);
      setExamForm({ id: null, subjectId: '', title: '', examDate: '', syllabus: '', confidenceLevel: 'Needs Review', studiedHours: 0 });
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const handleEditExam = (exam) => {
    setExamForm({
      id: exam._id,
      subjectId: exam.subjectId?._id || '',
      title: exam.title,
      examDate: exam.examDate.split('T')[0],
      syllabus: exam.syllabus || '',
      confidenceLevel: exam.confidenceLevel || 'Needs Review',
      studiedHours: exam.studiedHours || 0
    });
    setShowAddExam(true);
  };

  const handleDeleteExam = async (id) => {
    if (window.confirm('Are you sure you want to delete this exam?')) {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        await axios.delete(`http://localhost:5000/api/exams/${id}`, config);
        fetchData();
      } catch (error) {
        console.error(error);
      }
    }
  };

  if (loading) return <div className="animate-fade-in">Loading dashboard...</div>;

  const pendingAssignments = assignments.filter(a => a.status !== 'Completed');
  const upcomingDeadlines = [...pendingAssignments].sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).slice(0, 5);
  const upcomingExams = [...exams].filter(e => e.status !== 'Completed').sort((a, b) => new Date(a.examDate) - new Date(b.examDate)).slice(0, 5);

  const getDaysRemaining = (dateString) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(dateString);
    targetDate.setHours(0, 0, 0, 0);
    const diffTime = targetDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getConfidenceColor = (level) => {
    if (level === 'Very Ready') return 'var(--secondary)';
    if (level === 'Confident') return 'var(--primary)';
    return 'var(--warning)';
  };

  const tileContent = ({ date, view }) => {
    if (view === 'month') {
      const dateString = date.toDateString();
      const hasAssignment = assignments.some(a => new Date(a.deadline).toDateString() === dateString && a.status !== 'Completed');
      const hasExam = exams.some(e => new Date(e.examDate).toDateString() === dateString && e.status !== 'Completed');

      if (!hasAssignment && !hasExam) return <div className="calendar-events-container"></div>;

      return (
        <div className="calendar-events-container">
          {hasAssignment && <span className="calendar-event assignment"></span>}
          {hasExam && <span className="calendar-event exam"></span>}
        </div>
      );
    }
  };

  return (
    <div className="animate-fade-in">
      <header style={{ marginBottom: '2rem' }}>
        <h1 className="heading" style={{ fontSize: '2rem' }}>Good {new Date().getHours() < 12 ? 'Morning' : 'Evening'}, {user?.name.split(' ')[0]}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Here is your academic workload snapshot.</p>
      </header>

      {/* Top Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', padding: '1rem', borderRadius: '0.75rem' }}>
            <BookOpen size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Active Subjects</p>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>{subjects.length}</h2>
          </div>
        </div>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)', padding: '1rem', borderRadius: '0.75rem' }}>
            <Clock size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Pending Assignments</p>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>{pendingAssignments.length}</h2>
          </div>
        </div>
        <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '1rem', borderRadius: '0.75rem' }}>
            <AlertCircle size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Backlog Subjects</p>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>{subjects.filter(s => s.isBacklog).length}</h2>
          </div>
        </div>
      </div>

      {/* Tabs Selector */}
      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '1rem', marginBottom: '2rem' }}>
        <button 
          onClick={() => setActiveTab('assignments')}
          style={{ 
            background: activeTab === 'assignments' ? 'var(--surface)' : 'transparent',
            color: activeTab === 'assignments' ? 'var(--primary)' : 'var(--text-secondary)',
            padding: '0.75rem 1.5rem', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600
          }}
        >
          <BookOpen size={18} /> Assignments
        </button>
        <button 
          onClick={() => setActiveTab('exams')}
          style={{ 
            background: activeTab === 'exams' ? 'var(--surface)' : 'transparent',
            color: activeTab === 'exams' ? 'var(--primary)' : 'var(--text-secondary)',
            padding: '0.75rem 1.5rem', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600
          }}
        >
          <CalendarIcon size={18} /> Exams
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        {/* Left Column: Content based on active tab */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {activeTab === 'assignments' && (
            <>
              {/* Today's Focus Action Plan */}
              <TodaysFocus assignments={assignments} exams={exams} />

              {/* Heatmap Section */}
              <section className="glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 className="heading" style={{ fontSize: '1.25rem' }}>7-Day Workload Heatmap</h3>
                </div>
                <Heatmap assignments={assignments} />
              </section>

              {/* Assignments Section */}
              <section className="glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 className="heading" style={{ fontSize: '1.25rem' }}>Upcoming Deadlines</h3>
                  <button className="btn btn-primary" onClick={() => setShowAddAssignment(true)} style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}>
                    <Plus size={16} /> Add Task
                  </button>
                </div>
                
                {upcomingDeadlines.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                    No pending tasks. You’re all caught up!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {upcomingDeadlines.map(task => (
                      <div key={task._id} style={{ 
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                        padding: '1rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '0.5rem', border: '1px solid var(--glass-border)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <button 
                            onClick={() => handleStatusToggle(task._id, task.status)}
                            style={{ color: task.status === 'Completed' ? 'var(--secondary)' : 'var(--text-secondary)' }}
                          >
                            <CheckCircle size={20} />
                          </button>
                          <div>
                            <h4 style={{ fontWeight: 500, color: task.status === 'Completed' ? 'var(--text-secondary)' : 'white', textDecoration: task.status === 'Completed' ? 'line-through' : 'none' }}>
                              {task.title}
                            </h4>
                            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                              {task.subjectId?.name || 'General'} • Due {new Date(task.deadline).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                            {task.estimatedHours}h estimated
                          </div>
                          <button onClick={() => handleEditAssignment(task)} style={{ color: 'var(--text-secondary)' }} onMouseOver={e => e.currentTarget.style.color = 'var(--primary)'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}>
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => handleDeleteAssignment(task._id)} style={{ color: 'var(--text-secondary)' }} onMouseOver={e => e.currentTarget.style.color = 'var(--danger)'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}>
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'exams' && (
            <>
              {/* Exams Section */}
              <section className="glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 className="heading" style={{ fontSize: '1.25rem' }}>Upcoming Exams</h3>
                  <button 
                    onClick={() => setShowAddExam(true)}
                    style={{ background: 'transparent', color: 'var(--primary)', display: 'flex', alignItems: 'center' }}
                  >
                    <Plus size={20} />
                  </button>
                </div>
                
                {upcomingExams.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem' }}>No upcoming exams.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {upcomingExams.map(exam => {
                  const daysLeft = getDaysRemaining(exam.examDate);
                  const isUrgent = daysLeft <= 3;
                  
                  return (
                  <div key={exam._id} style={{ 
                    padding: '1rem', 
                    borderRadius: '0.5rem', 
                    background: isUrgent ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255, 255, 255, 0.03)',
                    borderLeft: `3px solid ${isUrgent ? 'var(--danger)' : 'var(--primary)'}`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                          <span style={{ fontWeight: 600, color: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FileWarning size={16} color={isUrgent ? "var(--danger)" : "var(--primary)"}/> {exam.title}
                          </span>
                          <span style={{ 
                            fontSize: '0.75rem', fontWeight: 600, padding: '0.1rem 0.5rem', borderRadius: '1rem',
                            background: isUrgent ? 'var(--danger)' : 'var(--surface)',
                            color: isUrgent ? 'white' : 'var(--text-secondary)'
                          }}>
                            {daysLeft < 0 ? 'Passed' : daysLeft === 0 ? 'Today' : `${daysLeft} Days Left`}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{exam.subjectId?.name || 'General'} • {new Date(exam.examDate).toLocaleDateString()}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button onClick={() => handleEditExam(exam)} style={{ color: 'var(--text-secondary)' }} onMouseOver={e => e.currentTarget.style.color = 'var(--primary)'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}>
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDeleteExam(exam._id)} style={{ color: 'var(--text-secondary)' }} onMouseOver={e => e.currentTarget.style.color = 'var(--danger)'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: getConfidenceColor(exam.confidenceLevel) }}>
                          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: getConfidenceColor(exam.confidenceLevel) }}></div>
                          {exam.confidenceLevel || 'Needs Review'}
                        </span>
                        <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                           <Timer size={14} /> {exam.studiedHours || 0}h studied
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                         <button className="btn" onClick={() => openPomodoro(exam)} style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                           <Clock size={12} /> Study Now
                         </button>
                         <button className="btn btn-primary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }} onClick={() => navigate('/ai-planner')}>
                           <Sparkles size={12} /> AI Plan
                         </button>
                      </div>
                    </div>
                  </div>
                )})}   </div>
                )}
              </section>
            </>
          )}

        </div>

        {/* Right Column: Shared across both tabs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <section className="glass-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 className="heading" style={{ fontSize: '1.25rem' }}>My Subjects</h3>
              <button 
                onClick={() => setShowAddSubject(true)}
                style={{ background: 'transparent', color: 'var(--primary)', display: 'flex', alignItems: 'center' }}
              >
                <Plus size={20} />
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {subjects.map(sub => (
                <div key={sub._id} style={{ 
                  padding: '1rem', 
                  borderRadius: '0.5rem', 
                  background: sub.isBacklog ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255, 255, 255, 0.03)',
                  borderLeft: `3px solid ${sub.isBacklog ? 'var(--danger)' : 'var(--primary)'}`
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 500 }}>{sub.name}</span>
                    {sub.isBacklog && <span style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', background: 'var(--danger)', color: 'white', borderRadius: '1rem' }}>Backlog</span>}
                  </div>
                </div>
              ))}
              {subjects.length === 0 && (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem' }}>No subjects added yet.</p>
              )}
            </div>
          </section>

          {activeTab === 'exams' && (
            <section className="glass-panel animate-fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 className="heading" style={{ fontSize: '1.25rem' }}>Academic Calendar</h3>
                <CalendarIcon size={20} color="var(--primary)" />
              </div>
              <Calendar 
                onChange={setSelectedDate} 
                value={selectedDate} 
                tileContent={tileContent}
                className="custom-calendar-container"
              />
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><span className="calendar-event assignment"></span> Assignment</div>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><span className="calendar-event exam"></span> Exam</div>
              </div>
            </section>
          )}

        </div>
      </div>

      {/* Modals for Adding data */}
      
      {/* Pomodoro Timer Modal */}
      {activePomodoroExam && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="glass-panel" style={{ width: '350px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 className="heading" style={{ marginBottom: '0.5rem' }}>Focus Session</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '2rem' }}>Studying for: <strong>{activePomodoroExam.title}</strong></p>
            
            <div style={{ 
              fontSize: '4rem', fontWeight: 700, fontFamily: 'monospace', color: 'var(--primary)', 
              background: 'rgba(99, 102, 241, 0.1)', padding: '1rem 2rem', borderRadius: '1rem',
              marginBottom: '2rem', border: '1px solid var(--glass-border)'
            }}>
              {formatTime(pomodoroTimeLeft)}
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', width: '100%' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setIsPomodoroActive(!isPomodoroActive)}>
                {isPomodoroActive ? 'Pause' : 'Start Focus'}
              </button>
              <button className="btn btn-primary" style={{ flex: 1, background: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={() => setActivePomodoroExam(null)}>
                Cancel
              </button>
            </div>
            <p style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Completing this session will add +0.5h to your studied time.
            </p>
          </div>
        </div>
      )}
      {showAddSubject && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div className="glass-panel" style={{ width: '400px' }}>
            <h3 className="heading" style={{ marginBottom: '1rem' }}>Add Subject</h3>
            <form onSubmit={handleAddSubject}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Subject Name</label>
                <input required type="text" value={subjectForm.name} onChange={e => setSubjectForm({...subjectForm, name: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="backlog" style={{ width: 'auto' }} checked={subjectForm.isBacklog} onChange={e => setSubjectForm({...subjectForm, isBacklog: e.target.checked})} />
                <label htmlFor="backlog" style={{ fontSize: '0.875rem' }}>Mark as Backlog (Requires Extra Attention)</label>
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddSubject(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Subject</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddAssignment && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div className="glass-panel" style={{ width: '400px' }}>
            <h3 className="heading" style={{ marginBottom: '1rem' }}>Add Assignment</h3>
            <form onSubmit={handleAddAssignment}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Task Title</label>
                <input required type="text" value={assignmentForm.title} onChange={e => setAssignmentForm({...assignmentForm, title: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Subject</label>
                <select required value={assignmentForm.subjectId} onChange={e => setAssignmentForm({...assignmentForm, subjectId: e.target.value})}>
                  <option value="">Select subject</option>
                  {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Deadline</label>
                  <input required type="date" value={assignmentForm.deadline} onChange={e => setAssignmentForm({...assignmentForm, deadline: e.target.value})} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Est. Hours</label>
                  <input required type="number" min="1" value={assignmentForm.estimatedHours} onChange={e => setAssignmentForm({...assignmentForm, estimatedHours: e.target.value})} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddAssignment(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddExam && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div className="glass-panel" style={{ width: '400px' }}>
            <h3 className="heading" style={{ marginBottom: '1rem' }}>{examForm.id ? 'Edit Exam' : 'Add Exam'}</h3>
            <form onSubmit={handleAddExam}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Exam Title</label>
                <input required type="text" value={examForm.title} onChange={e => setExamForm({...examForm, title: e.target.value})} placeholder="e.g. Midterm 1" />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Subject (Optional)</label>
                <select value={examForm.subjectId} onChange={e => setExamForm({...examForm, subjectId: e.target.value})}>
                  <option value="">Select a subject...</option>
                  {subjects.map(sub => (
                    <option key={sub._id} value={sub._id}>{sub.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                 <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Exam Date</label>
                 <input required type="date" value={examForm.examDate} onChange={e => setExamForm({...examForm, examDate: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                 <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Syllabus / Topics to Cover</label>
                 <textarea rows="3" value={examForm.syllabus} onChange={e => setExamForm({...examForm, syllabus: e.target.value})} placeholder="Chapters 1-3..."></textarea>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>Confidence Level</label>
                <select value={examForm.confidenceLevel} onChange={e => setExamForm({...examForm, confidenceLevel: e.target.value})}>
                  <option value="Needs Review">Needs Review</option>
                  <option value="Confident">Confident</option>
                  <option value="Very Ready">Very Ready</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddExam(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{examForm.id ? 'Update Exam' : 'Save Exam'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
