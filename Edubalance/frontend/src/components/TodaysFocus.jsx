import React, { useMemo } from 'react';
import { Clock, Coffee, CheckCircle, Sunrise } from 'lucide-react';

const TodaysFocus = ({ assignments = [], exams = [] }) => {
  // A helper component that takes active assignments and exams and creates a time-boxed schedule for exactly "Today"
  const todaysSchedule = useMemo(() => {
    // 1. Get assignments and exams that are NOT completed
    const activeTasks = assignments.filter(a => a.status !== 'Completed').map(a => ({...a, type: 'assignment', dateSort: a.deadline }));
    const activeExams = exams.filter(e => e.status !== 'Completed').map(e => ({...e, type: 'exam', dateSort: e.examDate }));
    
    // 2. Merge and sort them by deadline (most urgent first)
    const combinedTasks = [...activeTasks, ...activeExams].sort((a, b) => new Date(a.dateSort) - new Date(b.dateSort));
    
    // We'll generate a dummy schedule starting from the current hour or 9 AM, 
    // capping at 4 hours of strict 'Focus' time for demonstration purposes (you can adjust this limit).
    let currentHour = new Date().getHours();
    if (currentHour < 9) currentHour = 9; // Assume day starts at 9
    
    let schedule = [];
    let remainingFocusCapacity = 4; // Max 4 hours of focus scheduled for 'Today'
    
    for (let task of combinedTasks) {
      if (remainingFocusCapacity <= 0) break;
      
      const estimatedTime = task.type === 'exam' ? 2 : (task.estimatedHours || 2);
      const hoursDedicated = Math.min(estimatedTime, 2, remainingFocusCapacity); // Cap at 2 hours per task block
      
      // Add Study Block
      schedule.push({
        type: 'study',
        title: `Focus: ${task.title}`,
        time: `${currentHour}:00 - ${currentHour + hoursDedicated}:00`,
        duration: hoursDedicated,
        subject: task.subjectId?.name || 'General'
      });
      
      currentHour += hoursDedicated;
      remainingFocusCapacity -= hoursDedicated;
      
      // Add Break Block (30 mins) if we still have capacity left
      if (remainingFocusCapacity > 0) {
        schedule.push({
          type: 'break',
          title: 'Take a Break',
          time: `${currentHour}:00 - ${currentHour}:30`,
          duration: 0.5
        });
        currentHour += 1; // Round up the half hour to keep it simple for block visualization
      }
    }
    
    return schedule;
  }, [assignments]);

  if (todaysSchedule.length === 0) {
    return (
      <section className="glass-panel" style={{ textAlign: 'center', padding: '3rem' }}>
        <Sunrise size={48} color="var(--secondary)" style={{ margin: '0 auto 1rem', opacity: 0.8 }} />
        <h3 className="heading" style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>No Focus Required Today</h3>
        <p style={{ color: 'var(--text-secondary)' }}>You have no pending assignments or upcoming exams right now. Take the day off!</p>
      </section>
    );
  }

  return (
    <section className="glass-panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h3 className="heading" style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
             <Clock size={20} color="var(--primary)" /> Today's Focus
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Time-boxed schedule based on your urgent deadlines.</p>
        </div>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative' }}>
        {/* Render vertical timeline line */}
        <div style={{ position: 'absolute', left: '15px', top: '10px', bottom: '10px', width: '2px', background: 'var(--border-light)', zIndex: 0 }}></div>

        {todaysSchedule.map((block, idx) => (
          <div key={idx} style={{ 
            display: 'flex', gap: '1.5rem', position: 'relative', zIndex: 1,
            opacity: block.type === 'break' ? 0.7 : 1
          }}>
            {/* Timeline dot */}
            <div style={{ 
              width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
              background: block.type === 'break' ? 'var(--surface-hover)' : 'rgba(99, 102, 241, 0.1)',
              border: `2px solid ${block.type === 'break' ? 'var(--border)' : 'var(--primary)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: block.type === 'break' ? 'var(--text-secondary)' : 'var(--primary)'
            }}>
              {block.type === 'break' ? <Coffee size={14} /> : <CheckCircle size={14} />}
            </div>
            
            {/* Block Content */}
            <div style={{ 
              flex: 1, padding: '1rem', borderRadius: '0.5rem',
              background: block.type === 'break' ? 'transparent' : 'rgba(255, 255, 255, 0.03)',
              border: block.type === 'break' ? '1px dashed var(--border-light)' : '1px solid var(--glass-border)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ fontWeight: 600, color: block.type === 'break' ? 'var(--text-secondary)' : 'white' }}>{block.title}</h4>
                <span style={{ fontSize: '0.75rem', fontWeight: 500, background: 'var(--surface)', padding: '0.25rem 0.5rem', borderRadius: '1rem', color: 'var(--text-secondary)' }}>
                  {block.time}
                </span>
              </div>
              {block.type === 'study' && (
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {block.subject}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default TodaysFocus;
