import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const Heatmap = ({ assignments }) => {
  const chartData = useMemo(() => {
    // Group assignments by deadline day over the next 7 days
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = new Date();
    
    // Initialize data structure
    const data = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return {
        name: i === 0 ? 'Today' : days[d.getDay()],
        date: d.toISOString().split('T')[0],
        hours: 0,
        count: 0
      };
    });

    // Populate data
    assignments.forEach(assignment => {
      if (assignment.status === 'Completed') return;
      
      const deadline = new Date(assignment.deadline);
      const deadlineDateStr = deadline.toISOString().split('T')[0];
      
      const targetDay = data.find(d => d.date === deadlineDateStr);
      if (targetDay) {
        targetDay.hours += assignment.estimatedHours;
        targetDay.count += 1;
      }
    });

    return data;
  }, [assignments]);

  const getBarColor = (hours) => {
    if (hours === 0) return 'var(--surface-hover)';
    if (hours < 3) return 'var(--secondary)'; // Low workload (Green)
    if (hours < 6) return 'var(--warning)';   // Medium workload (Yellow)
    return 'var(--danger)';                   // High workload (Red)
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{ background: 'var(--surface)', padding: '1rem', border: '1px solid var(--border)', borderRadius: '0.5rem', boxShadow: 'var(--shadow-md)' }}>
          <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{label}</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Assignments Due: <span style={{ color: 'white' }}>{data.count}</span></p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Estimated Load: <span style={{ color: 'white' }}>{data.hours} hours</span></p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ width: '100%', height: 300 }}>
      {chartData.every(d => d.hours === 0) ? (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
          No upcoming deadlines in the next 7 days. Relax!
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="name" stroke="var(--text-secondary)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis stroke="var(--text-secondary)" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
            <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.hours)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default Heatmap;
