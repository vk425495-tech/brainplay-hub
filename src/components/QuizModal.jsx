import React, { useState } from 'react';
import { Lightbulb, Sparkles } from 'lucide-react';
import { getSubjectMeta } from '../data/questions';
import { sfx } from '../utils/sound';
import { launchConfetti } from '../utils/confetti';

export default function QuizModal({ question, title = 'Study Bonus Quiz!', subtitle = '', onComplete }) {
  const [selected, setSelected] = useState(null);
  const [showHint, setShowHint] = useState(false);

  if (!question) return null;
  const meta = getSubjectMeta(question.subject);
  const answered = selected !== null;
  const isCorrect = selected === question.answer;

  const handlePick = (idx) => {
    if (answered) return;
    setSelected(idx);
    if (idx === question.answer) {
      sfx.correct();
      launchConfetti(28);
    } else {
      sfx.wrong();
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div className="subject-pill" style={{ background: meta.bg, color: meta.color }}>
          <span>{meta.emoji}</span>
          <span>{meta.label} ({meta.hindi})</span>
        </div>

        <h3 style={{ fontSize: '1.05rem', color: 'var(--primary)', marginBottom: 4 }}>
          <Sparkles size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 700, marginBottom: 10 }}>
            {subtitle}
          </p>
        )}

        <div className="quiz-question">{question.q}</div>

        <div className="quiz-options">
          {question.options.map((opt, idx) => {
            let cls = 'quiz-opt';
            if (answered) {
              if (idx === question.answer) cls += ' correct';
              else if (idx === selected) cls += ' wrong';
            }
            return (
              <button
                key={idx}
                className={cls}
                disabled={answered}
                onClick={() => handlePick(idx)}
              >
                <span style={{ opacity: 0.6, marginRight: 6 }}>
                  {['A', 'B', 'C', 'D'][idx]}.
                </span>
                {opt}
              </button>
            );
          })}
        </div>

        {!answered && question.hint && (
          <div style={{ marginTop: 12 }}>
            {showHint ? (
              <div style={{ background: '#FFF9E6', color: '#8A5A00', padding: '9px 12px', borderRadius: 12, fontSize: '0.85rem', fontWeight: 800 }}>
                💡 Hint: {question.hint}
              </div>
            ) : (
              <button className="btn-ghost" style={{ fontSize: '0.8rem', padding: '7px 12px' }} onClick={() => setShowHint(true)}>
                <Lightbulb size={15} /> Need a Hint?
              </button>
            )}
          </div>
        )}

        {answered && (
          <>
            <div className={`quiz-feedback ${isCorrect ? 'good' : 'bad'}`}>
              {isCorrect
                ? '🎉 Shabash! Bilkul sahi jawab! Bonus unlocked!'
                : `😊 Koi baat nahi! Sahi jawab hai: "${question.options[question.answer]}". Next time pakka!`}
            </div>
            <button
              className="btn-primary"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => onComplete(isCorrect)}
            >
              Continue Game →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
