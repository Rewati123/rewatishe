"use client";

import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Send, X } from 'lucide-react';

export default function VoiceRecorder({ onSendVoice, onCancel }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const mediaRecorderRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const sendVoiceMessage = () => {
    if (audioBlob) {
      const file = new File([audioBlob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      onSendVoice(file);
      setAudioBlob(null);
      setRecordingTime(0);
    }
  };

  const cancelRecording = () => {
    if (isRecording) {
      stopRecording();
    }
    setAudioBlob(null);
    setRecordingTime(0);
    onCancel();
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isRecording && !audioBlob) {
    return (
      <button
        onClick={startRecording}
        className="p-2 hover:bg-gray-200 rounded-full"
      >
        <Mic className="w-5 h-5 text-gray-600" />
      </button>
    );
  }

  return (
    <div className="flex items-center space-x-2 bg-red-50 px-3 py-2 rounded-full">
      {isRecording ? (
        <>
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          <span className="text-sm font-mono text-red-600">{formatTime(recordingTime)}</span>
          <button
            onClick={stopRecording}
            className="p-1 hover:bg-red-200 rounded-full"
          >
            <Square className="w-4 h-4 text-red-600" />
          </button>
        </>
      ) : (
        <>
          <span className="text-sm text-gray-600">Voice message recorded</span>
          <button
            onClick={sendVoiceMessage}
            className="p-1 bg-green-500 hover:bg-green-600 rounded-full text-white"
          >
            <Send className="w-4 h-4" />
          </button>
        </>
      )}
      <button
        onClick={cancelRecording}
        className="p-1 hover:bg-gray-200 rounded-full"
      >
        <X className="w-4 h-4 text-gray-600" />
      </button>
    </div>
  );
}