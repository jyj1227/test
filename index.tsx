import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";

// --- Data Types ---
interface QuizItem {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface UserProgress {
  totalCorrect: number;
  totalAnswered: number;
  stickers: string[];
}

type Screen = 'home' | 'quiz' | 'quiz-ready' | 'scoreboard' | 'summary';
type Feedback = 'correct' | 'incorrect' | 'none';

// --- Sound Effects (Base64 encoded) ---
const sounds = {
    correct: new Audio("data:audio/wav;base64,UklGRlJ+AABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YU9+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//8AAAAA//-wD/EaXn/Kv9C/1z/bf+G/5r/s//C/8b/zv/V/9v/3//j/+f/7P/x//b//f8IACMAMgBAAEwAVgBiAGwAcQBzAHgAgwCOAJcAnwCvAL0AxADKAM4A1ADaAOMA6wDxAPgA/AEJAasC4gPxBQgG8AftCPgKIwvbDQgOoA7LD4AQ5hGqEqATbBQ4FSwWPhfyGGQZ+hqIG/Yc9R4AHukg3SKmI/8lEyYZJzYocCmJKxAsPy0lLjwv/DDcMTwz6TUkN0U4DTksOdg6eDv+PAY95D4UPwA/s0B+QUaCFoKewzNDh8PoRA9EjwTOhQhFakWZBfAGFMYfBkWGjAbQRwoHjEg8iKTI/8l5Sc5KB8qgytTLJEuci9SMIMxAzNpOQA4dTozO9Q8gD47P5VAQ0H/Qv9EN0YwR5NLCU5tT8VRmlSnVttXx1g3WQNaEFyWXtdi2mbUbd9xmnSAdsl56H0Of7aApIM7hJ2I2YvhjOKPSpBuk2eXe56YoKWinaKuoK+is6S1preuvcC/wMPFxsjJysvMzc7P0NHS09TV1tfY2dna29zd3t/g4eLj5OXm5+jp6uvs7e7v8PHy8/T19vf4+fr7/P3+/w=="),
    incorrect: new Audio("data:audio/wav;base64,UklGRqYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YYQAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg-w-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"),
    sticker: new Audio("data:audio/wav;base64,UklGRqYDAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YaQDAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg"),
};

// --- Helper Functions ---
const STICKERS = ['🌟', '🚀', '💡', '🏆', '🎯', '🎉', '🧠', '👍', '💯', '✨'];
const playSound = (sound: keyof typeof sounds) => {
    sounds[sound].currentTime = 0;
    sounds[sound].play().catch(e => console.error("Error playing sound:", e));
};

// --- React Components ---

const StickerModal: React.FC<{ newSticker: string, onClose: () => void }> = ({ newSticker, onClose }) => {
    useEffect(() => {
        playSound('sticker');
        const timer = setTimeout(onClose, 2500);
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className="sticker-modal-overlay">
            <div className="sticker-modal-content">
                <h2>새로운 스티커 획득!</h2>
                <div className="sticker celebration">{newSticker}</div>
            </div>
        </div>
    );
};

const QuizCreationScreen: React.FC<{
    onStartQuiz: (passage: string) => void;
    isLoading: boolean;
    error: string;
    passage: string;
    setPassage: (passage: string) => void;
}> = ({ onStartQuiz, isLoading, error, passage, setPassage }) => {

    const handleStartClick = () => {
        if (passage.trim()) {
            onStartQuiz(passage);
        }
    };

    return (
        <div className="screen teacher-home-screen">
            <h1>교과서 핵심 쏙쏙 퀴즈</h1>
            <textarea
                placeholder="여기에 교과서 지문을 붙여넣으세요..."
                value={passage}
                onChange={(e) => setPassage(e.target.value)}
                disabled={isLoading}
                rows={10}
            />
            <div className="button-group">
                <button onClick={handleStartClick} disabled={isLoading || !passage.trim()}>
                    {isLoading ? '퀴즈 생성 중...' : '퀴즈 생성하기'}
                </button>
            </div>
            {isLoading && <div className="loading-indicator">Gemini가 열심히 문제를 만들고 있어요! 🤖</div>}
            {error && <div className="error-message">{error}</div>}
        </div>
    );
};

const QuizReadyScreen: React.FC<{
    quizItems: QuizItem[];
    onNewQuiz: () => void;
    onStartQuiz: () => void;
}> = ({ quizItems, onNewQuiz, onStartQuiz }) => {
    return (
        <div className="screen quiz-ready-screen">
            <h2>퀴즈 미리보기</h2>
            <p>퀴즈가 준비되었습니다! 아래 문제를 확인하고 퀴즈를 시작하세요.</p>
            <div className="button-group">
                <button onClick={onStartQuiz}>퀴즈 시작하기</button>
                <button onClick={onNewQuiz}>새 퀴즈 만들기</button>
            </div>

            <div className="quiz-preview">
                <h3>생성된 문제 ({quizItems.length}개)</h3>
                {quizItems.map((item, index) => (
                    <div key={index} className="preview-item">
                        <h4>{index + 1}. {item.question}</h4>
                        <ul>
                            {item.options.map((option, optIndex) => (
                                <li key={optIndex} className={option === item.answer ? 'correct-answer' : ''}>
                                    {option} {option === item.answer ? '✅' : ''}
                                </li>
                            ))}
                        </ul>
                        <p className="preview-explanation"><strong>해설:</strong> {item.explanation}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};


const QuizScreen: React.FC<{
    quiz: QuizItem[];
    passage: string;
    onQuizComplete: (correctAnswers: number) => void;
}> = ({ quiz, passage, onQuizComplete }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<Feedback>('none');
    const [correctAnswersCount, setCorrectAnswersCount] = useState(0);

    const currentQuestion = quiz[currentIndex];

    const handleAnswerSelect = (option: string) => {
        if (selectedAnswer) return;

        setSelectedAnswer(option);
        if (option === currentQuestion.answer) {
            setFeedback('correct');
            setCorrectAnswersCount(prev => prev + 1);
            playSound('correct');
        } else {
            setFeedback('incorrect');
            playSound('incorrect');
        }
    };
    
    const handleNext = () => {
        if (currentIndex < quiz.length - 1) {
            setCurrentIndex(prev => prev + 1);
            setSelectedAnswer(null);
            setFeedback('none');
        } else {
            onQuizComplete(correctAnswersCount);
        }
    };

    return (
        <div className="screen quiz-screen">
            <div className="passage-container">
                <strong>제시문:</strong> {passage}
            </div>
            <h2 className="question-text">{currentQuestion.question}</h2>
            <div className="options-grid">
                {currentQuestion.options.map((option, index) => {
                    let className = "option-button";
                    if (selectedAnswer) {
                        if (option === currentQuestion.answer) {
                            className += " correct";
                        } else if (option === selectedAnswer) {
                            className += " incorrect";
                        }
                    }
                    return (
                        <button
                            key={index}
                            className={className}
                            onClick={() => handleAnswerSelect(option)}
                            disabled={!!selectedAnswer}
                        >
                            {option}
                        </button>
                    );
                })}
            </div>

            {feedback !== 'none' && (
                <div className={`feedback-container ${feedback}`}>
                    <p className={`feedback-text ${feedback}`}>{feedback === 'correct' ? '정답입니다!' : '오답입니다!'}</p>
                    <p className="explanation-text"><strong>해설:</strong> {currentQuestion.explanation}</p>
                </div>
            )}

            <div className="quiz-footer">
                 <p className="progress-text">문제 {currentIndex + 1} / {quiz.length}</p>
                {feedback !== 'none' && (
                    <button onClick={handleNext}>
                        {currentIndex < quiz.length - 1 ? '다음 문제' : '결과 보기'}
                    </button>
                )}
            </div>
        </div>
    );
};

const ScoreboardScreen: React.FC<{
    progress: UserProgress;
    onGoHome: () => void;
}> = ({ progress, onGoHome }) => {
    return (
        <div className="screen scoreboard-screen">
            <h2>나의 스티커 보드</h2>
            <div className="score-summary">
                <p>총 맞힌 문제: {progress.totalCorrect}개</p>
                <p>총 푼 문제: {progress.totalAnswered}개</p>
            </div>
            <div className="sticker-board">
                {progress.stickers.length > 0 ? (
                    progress.stickers.map((sticker, index) => (
                        <span key={index} className="sticker" title={`Sticker ${index + 1}`}>
                            {sticker}
                        </span>
                    ))
                ) : (
                    <p>아직 스티커가 없어요. 퀴즈를 풀고 10문제를 맞혀보세요!</p>
                )}
            </div>
            <div className="button-group">
                <button onClick={onGoHome}>새 퀴즈 만들기</button>
            </div>
        </div>
    );
};

const SummaryScreen: React.FC<{
    score: number;
    total: number;
    onGoHome: () => void;
    onShowScoreboard: () => void;
}> = ({ score, total, onGoHome, onShowScoreboard }) => {
    return (
        <div className="screen summary-screen">
            <h1>퀴즈 완료!</h1>
            <h2>{total}문제 중 {score}개를 맞혔습니다!</h2>
            <div className="button-group">
                <button onClick={onGoHome}>새로운 퀴즈 만들기</button>
                <button onClick={onShowScoreboard}>점수판 보기</button>
            </div>
        </div>
    );
};


const App: React.FC = () => {
    const [screen, setScreen] = useState<Screen>('home');
    const [quiz, setQuiz] = useState<QuizItem[]>([]);
    const [passage, setPassage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [sessionScore, setSessionScore] = useState(0);
    const [showStickerModal, setShowStickerModal] = useState(false);
    const [newSticker, setNewSticker] = useState('');
    
    const [userProgress, setUserProgress] = useState<UserProgress>(() => {
        try {
            const savedProgress = localStorage.getItem('quizAppProgress');
            return savedProgress ? JSON.parse(savedProgress) : { totalCorrect: 0, totalAnswered: 0, stickers: [] };
        } catch {
            return { totalCorrect: 0, totalAnswered: 0, stickers: [] };
        }
    });
    
    const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.API_KEY as string }), []);

    useEffect(() => {
        localStorage.setItem('quizAppProgress', JSON.stringify(userProgress));
    }, [userProgress]);

    const generateQuiz = useCallback(async (text: string) => {
        setIsLoading(true);
        setError('');
        setPassage(text);
        try {
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: `이 지문을 바탕으로 객관식 퀴즈 10문제를 만들어줘. 각 문제에는 4개의 보기와 정답, 그리고 해설이 포함되어야 해: "${text}"`,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                question: { type: Type.STRING },
                                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                answer: { type: Type.STRING },
                                explanation: { type: Type.STRING }
                            },
                            required: ["question", "options", "answer", "explanation"]
                        }
                    }
                }
            });
            
            const jsonResponse = JSON.parse(response.text);
            
            if (Array.isArray(jsonResponse) && jsonResponse.length > 0 && jsonResponse.every(q => q.question && q.options && q.answer && q.explanation)) {
                const validatedQuiz = jsonResponse.map((q: QuizItem) => {
                    const options = [...q.options];
                    while (options.length < 4) options.push("N/A");
                    if (!options.includes(q.answer)) {
                        options[Math.floor(Math.random() * 4)] = q.answer;
                    }
                    return {...q, options: options.slice(0, 4)};
                }).slice(0, 10);

                setQuiz(validatedQuiz);
                setScreen('quiz-ready');

            } else {
                 throw new Error("생성된 퀴즈 형식이 올바르지 않습니다.");
            }

        } catch (err) {
            console.error("Gemini API Error:", err);
            setError("퀴즈를 생성하는 데 실패했습니다. 잠시 후 다시 시도해 주세요.");
        } finally {
            setIsLoading(false);
        }
    }, [ai]);

    const handleQuizComplete = (correctAnswers: number) => {
        const previousTotalCorrect = userProgress.totalCorrect;
        const newTotalCorrect = previousTotalCorrect + correctAnswers;
        
        const stickersToAdd = Math.floor(newTotalCorrect / 10) - Math.floor(previousTotalCorrect / 10);

        if (stickersToAdd > 0) {
            const nextStickerIndex = userProgress.stickers.length % STICKERS.length;
            const newStickerEarned = STICKERS[nextStickerIndex];
            setNewSticker(newStickerEarned);
            
            setUserProgress(prev => ({
                totalCorrect: newTotalCorrect,
                totalAnswered: prev.totalAnswered + quiz.length,
                stickers: [...prev.stickers, newStickerEarned]
            }));
            
            setShowStickerModal(true);
        } else {
            setUserProgress(prev => ({
                ...prev,
                totalCorrect: newTotalCorrect,
                totalAnswered: prev.totalAnswered + quiz.length
            }));
        }

        setSessionScore(correctAnswers);
        setScreen('summary');
    };

    const handleStickerModalClose = () => {
        setShowStickerModal(false);
    };

    const resetToHome = useCallback(() => {
        setQuiz([]);
        setError('');
        setPassage('');
        setScreen('home');
    }, []);
    
    const renderScreen = () => {
        switch (screen) {
            case 'home':
                return <QuizCreationScreen 
                    onStartQuiz={generateQuiz} 
                    isLoading={isLoading} 
                    error={error} 
                    passage={passage}
                    setPassage={setPassage}
                />;
            case 'quiz-ready':
                 return <QuizReadyScreen 
                    quizItems={quiz} 
                    onNewQuiz={resetToHome}
                    onStartQuiz={() => setScreen('quiz')} 
                />;
            case 'quiz':
                return <QuizScreen quiz={quiz} passage={passage} onQuizComplete={handleQuizComplete} />;
            case 'scoreboard':
                return <ScoreboardScreen progress={userProgress} onGoHome={resetToHome} />;
            case 'summary':
                return <SummaryScreen 
                    score={sessionScore} 
                    total={quiz.length} 
                    onGoHome={resetToHome}
                    onShowScoreboard={() => setScreen('scoreboard')}
                 />;
            default:
                return <QuizCreationScreen 
                    onStartQuiz={generateQuiz} 
                    isLoading={isLoading} 
                    error={error} 
                    passage={passage}
                    setPassage={setPassage}
                />;
        }
    };
    
    return (
        <>
            {renderScreen()}
            {showStickerModal && <StickerModal newSticker={newSticker} onClose={handleStickerModalClose} />}
        </>
    );
};

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(<App />);