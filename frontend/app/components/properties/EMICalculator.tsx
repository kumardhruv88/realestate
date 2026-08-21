'use client';

import { useState } from 'react';

interface Props {
  price: number;
}

export default function EMICalculator({ price }: Props) {
  // Default assumptions: 80% loan, 8.5% interest, 20 years
  const [loanAmount, setLoanAmount] = useState(Math.floor(price * 0.8));
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

  // EMI Formula: P x R x (1+R)^N / [(1+R)^N-1]
  // P = Principal loan amount
  // R = Monthly interest rate = Annual Rate / 12 / 100
  // N = Tenure in months
  const monthlyRate = interestRate / 12 / 100;
  const tenureMonths = tenureYears * 12;
  
  const emi = loanAmount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths) / (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  const totalAmount = emi * tenureMonths;
  const totalInterest = totalAmount - loanAmount;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    fontFamily: 'var(--font-sans)',
    fontSize: '1rem',
    color: 'var(--text-primary)',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid var(--border)',
    padding: '8px 0',
    outline: 'none',
    marginBottom: '8px'
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--font-sans)',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
    color: 'var(--text-muted)',
    display: 'block',
    marginBottom: '8px'
  };

  return (
    <div style={{
      border: '1px solid var(--border)',
      padding: '32px',
      backgroundColor: 'transparent',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
          textTransform: 'uppercase', letterSpacing: '0.12em',
          color: 'var(--text-muted)'
        }}>
          § EMI CALCULATOR
        </div>
        <div style={{
          fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
          color: 'var(--text-muted)', fontStyle: 'italic'
        }}>
          Estimate monthly payments
        </div>
      </div>

      <div style={{ display: 'flex', gap: '48px', flexWrap: 'wrap' }}>
        {/* Controls */}
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <label style={labelStyle}>Loan Amount (₹)</label>
            <input 
              type="number" 
              value={loanAmount} 
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              style={inputStyle}
            />
            <input 
              type="range" 
              min={100000} max={price} step={100000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--text-accent)' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Interest Rate (% p.a.)</label>
            <input 
              type="number" 
              value={interestRate} 
              onChange={(e) => setInterestRate(Number(e.target.value))}
              step={0.1}
              style={inputStyle}
            />
            <input 
              type="range" 
              min={5} max={15} step={0.1}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--text-accent)' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Tenure (Years)</label>
            <input 
              type="number" 
              value={tenureYears} 
              onChange={(e) => setTenureYears(Number(e.target.value))}
              style={inputStyle}
            />
            <input 
              type="range" 
              min={1} max={30} step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--text-accent)' }}
            />
          </div>
        </div>

        {/* Results */}
        <div style={{
          flex: '1 1 300px',
          backgroundColor: 'var(--bg-dark)',
          padding: '32px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: '24px'
        }}>
          <div>
            <div style={{
              fontFamily: 'var(--font-sans)', fontSize: '0.75rem',
              textTransform: 'uppercase', letterSpacing: '0.1em',
              color: 'var(--text-muted)', marginBottom: '8px'
            }}>
              Monthly EMI
            </div>
            <div style={{
              fontFamily: 'var(--font-serif)', fontSize: '2.5rem',
              color: 'var(--text-accent)', fontWeight: 'bold'
            }}>
              {formatCurrency(emi)}
            </div>
          </div>

          <div style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.1)' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <div style={{
                fontFamily: 'var(--font-sans)', fontSize: '0.65rem',
                textTransform: 'uppercase', letterSpacing: '0.1em',
                color: 'var(--text-muted)', marginBottom: '4px'
              }}>
                Principal
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', color: 'var(--white)' }}>
                {formatCurrency(loanAmount)}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{
                fontFamily: 'var(--font-sans)', fontSize: '0.65rem',
                textTransform: 'uppercase', letterSpacing: '0.1em',
                color: 'var(--text-muted)', marginBottom: '4px'
              }}>
                Total Interest
              </div>
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', color: 'var(--white)' }}>
                {formatCurrency(totalInterest)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
