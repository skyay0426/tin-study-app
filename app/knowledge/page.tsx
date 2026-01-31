'use client';

import { supabase } from '@/lib/supabaseClient';
import { useEffect, useState } from 'react';

export default function KnowledgePage() {
  const [notes, setNotes] = useState<any[]>([]);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadNotes();
  }, []);

  async function loadNotes() {
    setLoading(true);
    const { data, error } = await supabase
      .from('knowledge_base')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('載入失敗', error);
      alert('載入知識筆記失敗：' + error.message);
    } else {
      setNotes(data || []);
    }
    setLoading(false);
  }

  async function handleAddNote() {
    if (!subject || !topic || !content) {
      alert('請填寫所有欄位');
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from('knowledge_base')
      .insert([{ subject, topic, content }]);

    if (error) {
      alert('新增失敗：' + error.message);
    } else {
      setSubject('');
      setTopic('');
      setContent('');
      loadNotes();
    }
    setLoading(false);
  }

  return (
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8 text-center">Knowledge Data Base</h1>

      {/* 新增表單 */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-10">
        <h2 className="text-xl font-semibold mb-4">Add New Notes</h2>
        <input
          type="text"
          placeholder="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full p-3 mb-3 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="text"
          placeholder="Topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full p-3 mb-3 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <textarea
          placeholder="Content..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full p-3 mb-4 border rounded h-40 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={handleAddNote}
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 rounded font-medium hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? 'Adding...' : 'Add Notes'}
        </button>
      </div>

      {/* 筆記列表 */}
      <h2 className="text-2xl font-semibold mb-4">Saved Notes</h2>
      {loading && <p className="text-center">Loading...</p>}
      {notes.length === 0 && !loading && (
        <p className="text-center text-gray-500">No notes added currently</p>
      )}
      <div className="space-y-6">
        {notes.map((note) => (
          <div key={note.id} className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-500">
            <h3 className="text-xl font-bold mb-2">{note.subject} - {note.topic}</h3>
            <p className="whitespace-pre-wrap mb-4">{note.content}</p>
            <p className="text-sm text-gray-500">
              {new Date(note.created_at).toLocaleString('zh-TW', { timeZone: 'Asia/Hong_Kong' })}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}