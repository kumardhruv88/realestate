'use client';

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { PricePoint } from '../../lib/types';

interface Props {
  data: PricePoint[];
}

export default function PriceHistoryChart({ data }: Props) {
  // Format price for axis (e.g., 1.5Cr)
  const formatPrice = (val: number) => {
    if (val >= 10000000) return `${(val / 10000000).toFixed(1)}Cr`;
    if (val >= 100000) return `${(val / 100000).toFixed(1)}L`;
    return val.toLocaleString('en-IN');
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: 'var(--bg-primary)',
          border: '1px solid var(--border)',
          padding: '12px',
          fontFamily: 'var(--font-sans)',
        }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '4px' }}>{label}</div>
          <div style={{ fontSize: '1rem', color: 'var(--text-accent)', fontWeight: 600 }}>
            ₹{formatPrice(payload[0].value)}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{
      border: '1px solid var(--border)',
      padding: '24px',
      backgroundColor: 'transparent',
    }}>
      <div style={{
        fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
        textTransform: 'uppercase', letterSpacing: '0.12em',
        color: 'var(--text-muted)', marginBottom: '24px'
      }}>
        § PRICE TRENDS
      </div>
      <div style={{ height: '300px', width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <XAxis 
              dataKey="month" 
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: '0.7rem', fontFamily: 'var(--font-sans)' }}
              dy={10}
            />
            <YAxis 
              tickFormatter={formatPrice}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: '0.7rem', fontFamily: 'var(--font-sans)' }}
              dx={-10}
            />
            <Tooltip content={<CustomTooltip />} />
            <Line 
              type="monotone" 
              dataKey="price" 
              stroke="var(--text-accent)" 
              strokeWidth={2}
              dot={{ r: 4, fill: 'var(--bg-primary)', stroke: 'var(--text-accent)', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: 'var(--text-accent)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
