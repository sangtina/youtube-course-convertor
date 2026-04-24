import React, { useState, useRef, useEffect } from 'react'
import axios from 'axios'
import YouTube from 'react-youtube'

function App() {
  const [url, setUrl] = useState('')
  const [courseData, setCourseData] = useState(null)
  const [checkedChapters, setCheckedChapters] = useState({})
  const [currentTime, setCurrentTime] = useState(0)
  const [chapterProgress, setChapterProgress] = useState({})
  const [loading, setLoading] = useState(false)
  const [showBadge, setShowBadge] = useState(false) // State for the skill card
  const [openMenuIndex, setOpenMenuIndex] = useState(null)
  const [summaries, setSummaries] = useState({})
  const [loadingSummary, setLoadingSummary] = useState({})
  const [quizzes, setQuizzes] = useState({})
  const [loadingQuiz, setLoadingQuiz] = useState({})
  const [quizStates, setQuizStates] = useState({})
  const [expandedSections, setExpandedSections] = useState({})
  const playerRef = useRef(null)

  // 🛠️ FIX: Robust Regex to extract YouTube ID
  const getYouTubeID = (url) => {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[7].length === 11) ? match[7] : null;
  };

  const fetchCourse = async () => {
    if (!url) return alert("Paste a link first!");
    setLoading(true);
    setShowBadge(false); // Reset badge for new course
    try {
      const response = await axios.get(`http://localhost:5000/course?url=${url}`);
      setCourseData(response.data);
      setCheckedChapters({});
      setChapterProgress({});
      setSummaries({});
      setLoadingSummary({});
      setQuizzes({});
      setLoadingQuiz({});
      setQuizStates({});
      setExpandedSections({});
      setOpenMenuIndex(null);
    } catch (error) {
      alert("Backend Error: Ensure server.js is running!");
    }
    setLoading(false);
  }

  const toggleSection = (index, type, forceState) => {
      setExpandedSections(prev => {
          const section = prev[index] || {};
          const current = section[type] ?? true;
          const newState = forceState !== undefined ? forceState : !current;
          return { ...prev, [index]: { ...section, [type]: newState } };
      });
  }

  const handleSummarize = async (index, startTime, endTime) => {
    setOpenMenuIndex(null); // Close the menu
    setLoadingSummary(prev => ({ ...prev, [index]: true }));
    toggleSection(index, 'summary', true);

    try {
      const videoId = getYouTubeID(url);
      const response = await axios.post(`http://localhost:5000/api/summarize`, {
        videoId,
        startTime,
        endTime
      });
      setSummaries(prev => ({ ...prev, [index]: response.data.summary }));
    } catch (error) {
      setSummaries(prev => ({ ...prev, [index]: ["⚠️ Error: Transcription limit reached or none available."] }));
    }
    setLoadingSummary(prev => ({ ...prev, [index]: false }));
  }

  const handleQuizStart = async (index, startTime, endTime) => {
    setOpenMenuIndex(null);
    setLoadingQuiz(prev => ({ ...prev, [index]: true }));
    toggleSection(index, 'quiz', true);

    try {
      const videoId = getYouTubeID(url);
      const response = await axios.post(`http://localhost:5000/api/generate-quiz`, {
        videoId, startTime, endTime
      });
      const qData = response.data.questions || [];
      setQuizzes(prev => ({ ...prev, [index]: qData }));
      setQuizStates(prev => ({ ...prev, [index]: { currentIndex: 0, completed: false, answers: {} } }));
    } catch (error) {
      setQuizzes(prev => ({ ...prev, [index]: [] }));
    }
    setLoadingQuiz(prev => ({ ...prev, [index]: false }));
  }

  const handleOptionSelect = (chapterIndex, qIndex, option, isCorrect) => {
     if(quizStates[chapterIndex]?.answers[qIndex]) return;

     setQuizStates(prev => {
        const currentChapterState = prev[chapterIndex] || {};
        return {
           ...prev,
           [chapterIndex]: {
              ...currentChapterState,
              answers: {
                 ...(currentChapterState.answers || {}),
                 [qIndex]: { option, isCorrect }
              }
           }
        };
     });

     setTimeout(() => {
         setQuizStates(prev => {
             const currentChapterState = prev[chapterIndex] || {};
             const nextIndex = currentChapterState.currentIndex + 1;
             return {
                 ...prev,
                 [chapterIndex]: {
                     ...currentChapterState,
                     currentIndex: nextIndex < quizzes[chapterIndex].length ? nextIndex : currentChapterState.currentIndex,
                     completed: nextIndex >= quizzes[chapterIndex].length
                 }
             };
         });
     }, 1500);
  }

  // Check if course is finished whenever checkedChapters updates
  useEffect(() => {
    if (courseData && Object.keys(checkedChapters).length === courseData.chapters.length) {
      const allDone = Object.values(checkedChapters).every(val => val === true);
      if (allDone) setShowBadge(true);
    }
  }, [checkedChapters, courseData]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (playerRef.current && courseData) {
        const now = playerRef.current.getCurrentTime();
        setCurrentTime(now);

        const activeIndex = courseData.chapters.findIndex((ch, i) => {
          const start = ch.start_time;
          const next = courseData.chapters[i + 1];
          const end = next ? next.start_time : playerRef.current.getDuration();
          return now >= start && now < end;
        });

        if (activeIndex !== -1) {
          const ch = courseData.chapters[activeIndex];
          const next = courseData.chapters[activeIndex + 1];
          const start = ch.start_time;
          const end = next ? next.start_time : playerRef.current.getDuration();

          const currentPct = ((now - start) / (end - start)) * 100;

          setChapterProgress(prev => {
            const oldPct = prev[activeIndex] || 0;
            const newPct = Math.max(oldPct, currentPct);
            if (newPct >= 98 && !checkedChapters[activeIndex]) {
              setCheckedChapters(v => ({ ...v, [activeIndex]: true }));
            }
            return { ...prev, [activeIndex]: newPct };
          });
        }
      }
    }, 500);
    return () => clearInterval(interval);
  }, [courseData, checkedChapters]);

  const handleChapterClick = (seconds) => {
    if (playerRef.current) {
      playerRef.current.seekTo(seconds);
      playerRef.current.playVideo();
    }
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '1200px', margin: '0 auto', position: 'relative' }}>

      {/* 🏅 SKILL BADGE MODAL */}
      {showBadge && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex',
          justifyContent: 'center', alignItems: 'center'
        }}>
          <div style={{
            backgroundColor: 'white', padding: '40px', borderRadius: '15px',
            textAlign: 'center', boxShadow: '0 0 20px gold'
          }}>
            <h1 style={{ fontSize: '50px', margin: 0 }}>🏆</h1>
            <h2 style={{ color: '#333' }}>Course Completed!</h2>
            <p>You've mastered: <strong>{courseData.title}</strong></p>
            <div style={{
              margin: '20px auto', width: '150px', height: '150px',
              border: '5px solid gold', borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff9e6'
            }}>
              <span style={{ fontWeight: 'bold', color: 'gold' }}>SKILL BADGE</span>
            </div>
            <button
              onClick={() => setShowBadge(false)}
              style={{ padding: '10px 20px', cursor: 'pointer', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '5px' }}
            >
              Claim & Close
            </button>
          </div>
        </div>
      )}

      <h1 style={{ textAlign: 'center', color: 'red' }}>🎥 YouTube Course Converter</h1>

      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <input
          type="text"
          placeholder="Paste Link..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          style={{ width: '400px', padding: '10px' }}
        />
        <button onClick={fetchCourse} style={{ padding: '10px 20px', marginLeft: '10px' }}>
          {loading ? 'Loading...' : 'Generate Course'}
        </button>
      </div>

      {courseData && (
        <div style={{ display: 'flex', gap: '30px' }}>
          <div style={{ flex: 2 }}>
            {getYouTubeID(url) ? (
              <YouTube
                videoId={getYouTubeID(url)}
                onReady={(e) => playerRef.current = e.target}
                opts={{ width: '100%', height: '450px' }}
              />
            ) : (
              <div style={{ height: '450px', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                Invalid Video ID
              </div>
            )}
            <h2>{courseData.title}</h2>
          </div>

          <div style={{ flex: 1, border: '1px solid #ddd', padding: '20px', borderRadius: '8px', maxHeight: '500px', overflowY: 'auto' }}>
            <h3>Course Content</h3>
            {courseData.chapters.map((ch, i) => (
              <div
                key={i}
                onClick={() => handleChapterClick(ch.start_time)}
                style={{ padding: '15px 0', borderBottom: '1px solid #eee', cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', position: 'relative' }}>
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={checkedChapters[i] || false}
                      onChange={() => setCheckedChapters(prev => ({ ...prev, [i]: !prev[i] }))}
                      onClick={(e) => e.stopPropagation()}
                      style={{ marginRight: '10px' }}
                    />
                    <span style={{ fontWeight: (chapterProgress[i] > 0 && chapterProgress[i] < 98) ? 'bold' : 'normal' }}>
                      {ch.title}
                    </span>
                  </div>
                  
                  {/* THREE DOT MENU BUTTON */}
                  <div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuIndex(openMenuIndex === i ? null : i);
                      }}
                      style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#666', padding: '0 5px' }}
                    >
                      ⋮
                    </button>
                    {openMenuIndex === i && (
                      <div style={{ 
                        position: 'absolute', top: '100%', right: 0, background: 'white', 
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)', borderRadius: '8px', padding: '10px', 
                        zIndex: 10, width: '200px', border: '1px solid #eee'
                      }}>
                        <button 
                          onClick={(e) => {
                             e.stopPropagation();
                             const nextCh = courseData.chapters[i + 1];
                             const endTime = nextCh ? nextCh.start_time : null;
                             handleSummarize(i, ch.start_time, endTime);
                          }}
                          style={{
                            display: 'block', width: '100%', padding: '10px', background: 'none', 
                            border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: '4px',
                            color: '#333', fontSize: '14px', fontWeight: 'bold'
                          }}
                          onMouseOver={(e) => e.target.style.background = '#f0f4ff'}
                          onMouseOut={(e) => e.target.style.background = 'none'}
                        >
                          📝 Summarise this chapter
                        </button>
                        <button 
                          onClick={(e) => {
                             e.stopPropagation();
                             const nextCh = courseData.chapters[i + 1];
                             const endTime = nextCh ? nextCh.start_time : null;
                             handleQuizStart(i, ch.start_time, endTime);
                          }}
                          style={{
                            display: 'block', width: '100%', padding: '10px', background: 'none', 
                            border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: '4px',
                            color: '#333', fontSize: '14px', fontWeight: 'bold'
                          }}
                          onMouseOver={(e) => e.target.style.background = '#fff4e6'}
                          onMouseOut={(e) => e.target.style.background = 'none'}
                        >
                          ❓ Take chapter quiz
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ width: '100%', height: '6px', background: '#e0e0e0', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{
                    width: `${chapterProgress[i] || 0}%`,
                    height: '100%',
                    background: checkedChapters[i] ? '#4caf50' : '#007bff',
                    transition: 'width 0.3s ease'
                  }} />
                </div>

                {/* SUMMARY SECTION */}
                {(loadingSummary[i] || summaries[i]) && (
                  <div onClick={(e) => e.stopPropagation()} style={{ marginTop: '15px', padding: '15px', background: '#f8f9fa', borderRadius: '8px', borderLeft: '4px solid #007bff', fontSize: '14px', cursor: 'default' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => toggleSection(i, 'summary')}>
                       <h4 style={{ margin: '0 0 10px 0', color: '#007bff' }}>✨ Chapter Summary</h4>
                       <span style={{ fontSize: '12px' }}>{expandedSections[i]?.summary !== false ? '△' : '▽'}</span>
                    </div>
                    {expandedSections[i]?.summary !== false && (
                        loadingSummary[i] ? (
                           <p style={{ color: '#666', fontStyle: 'italic', margin: 0 }}>🤖 AI is reading the transcript and summarizing...</p>
                        ) : (
                           <ul style={{ margin: 0, paddingLeft: '20px', color: '#444' }}>
                             {summaries[i]?.map((bullet, idx) => (
                               <li key={idx} style={{ marginBottom: '6px', lineHeight: '1.4' }}>{bullet}</li>
                             ))}
                           </ul>
                        )
                    )}
                  </div>
                )}

                {/* QUIZ SECTION */}
                {(loadingQuiz[i] || quizzes[i]) && (
                  <div onClick={(e) => e.stopPropagation()} style={{ marginTop: '15px', padding: '15px', background: '#fff9e6', borderRadius: '8px', borderLeft: '4px solid #ff9800', fontSize: '14px', cursor: 'default', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }} onClick={() => toggleSection(i, 'quiz')}>
                       <h4 style={{ margin: '0 0 10px 0', color: '#ff9800' }}>🧠 Chapter Quiz</h4>
                       <span style={{ fontSize: '12px' }}>{expandedSections[i]?.quiz !== false ? '△' : '▽'}</span>
                    </div>
                    
                    {expandedSections[i]?.quiz !== false && (
                       loadingQuiz[i] ? (
                           <p style={{ color: '#666', fontStyle: 'italic', margin: 0 }}>💭 Distilling knowledge blocks locally...</p>
                       ) : (
                           quizStates[i]?.completed ? (
                               <div style={{ textAlign: 'center', padding: '20px' }}>
                                   <h3 style={{ color: '#4caf50', margin: '0 0 10px 0' }}>🎉 You've completed the quiz!</h3>
                                   <p style={{ color: '#555', marginBottom: '20px' }}>Good job applying your knowledge for this chapter.</p>
                                   {i < courseData.chapters.length - 1 && (
                                       <button 
                                           onClick={(e) => {
                                               e.stopPropagation();
                                               const nextStartTime = courseData.chapters[i+1].start_time;
                                               handleChapterClick(nextStartTime);
                                           }}
                                           style={{ padding: '10px 20px', background: '#ff9800', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                                       >
                                           Watch Next Chapter ⏭️
                                       </button>
                                   )}
                               </div>
                           ) : (
                               <div style={{ position: 'relative', overflow: 'hidden', minHeight: '180px' }}>
                                   <div style={{
                                       display: 'flex',
                                       transition: 'transform 0.5s ease-in-out',
                                       transform: `translateX(-${(quizStates[i]?.currentIndex || 0) * 100}%)`,
                                       alignItems: 'flex-start'
                                   }}>
                                       {quizzes[i]?.map((q, qIndex) => (
                                           <div key={qIndex} style={{ minWidth: '100%', boxSizing: 'border-box', padding: '10px 5px' }}>
                                               <p style={{ fontWeight: 'bold', marginBottom: '15px', color: '#333' }}>
                                                   <span style={{ color: '#999', fontSize: '12px', display: 'block', marginBottom: '5px' }}>Question {qIndex + 1} of {quizzes[i].length}</span>
                                                   {q.question}
                                               </p>
                                               <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                   {q.options.map((opt, oIndex) => {
                                                       const ansState = quizStates[i]?.answers[qIndex];
                                                       let bg = '#fff';
                                                       let color = '#333';
                                                       let border = '1px solid #ccc';
                                                       if (ansState) {
                                                           if (ansState.option === opt) {
                                                               bg = ansState.isCorrect ? '#d4edda' : '#f8d7da';
                                                               color = ansState.isCorrect ? '#155724' : '#721c24';
                                                               border = ansState.isCorrect ? '1px solid #c3e6cb' : '1px solid #f5c6cb';
                                                           } else if (opt === q.answer) {
                                                               bg = '#d4edda';
                                                               color = '#155724';
                                                               border = '1px solid #c3e6cb';
                                                           }
                                                       }

                                                       return (
                                                           <button
                                                               key={oIndex}
                                                               onClick={(e) => {
                                                                   e.stopPropagation();
                                                                   handleOptionSelect(i, qIndex, opt, opt === q.answer);
                                                               }}
                                                               style={{
                                                                   padding: '10px 15px', textAlign: 'left', borderRadius: '5px',
                                                                   background: bg, color: color, border: border,
                                                                   cursor: ansState ? 'default' : 'pointer',
                                                                   transition: 'background 0.2s, box-shadow 0.2s',
                                                                   boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                                                               }}
                                                           >
                                                               {opt}
                                                           </button>
                                                       )
                                                   })}
                                               </div>
                                           </div>
                                       ))}
                                   </div>
                               </div>
                           )
                       )
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default App