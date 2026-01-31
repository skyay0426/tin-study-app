'use client';

import { supabase } from '@/lib/supabaseClient';
import { useEffect, useState } from 'react';

type Paper = {
  id: string;
  subject: string | null;
  year: string | null;
  file_url: string | null;
  marking_scheme_url: string | null; // 新增
  completed: boolean;
  created_at: string;
};

export default function PastPapersPage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [subject, setSubject] = useState('');
  const [paperType, setPaperType] = useState('');
  const [year, setYear] = useState('');
  const [paperFile, setPaperFile] = useState<File | null>(null);
  const [markingFile, setMarkingFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [openSubjects, setOpenSubjects] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadPapers();
  }, []);

  async function loadPapers() {
    setLoading(true);
    const { data, error } = await supabase
      .from('past_papers')
      .select('*')
      .order('subject', { ascending: true })
      .order('year', { ascending: false });

    if (error) {
      console.error('載入試卷失敗', error);
      alert('載入試卷失敗：' + error.message);
    } else {
      setPapers((data as Paper[]) || []);
    }
    setLoading(false);
  }

  async function handleUpload() {
    if (!subject || !paperType || !year || !paperFile) {
      alert('請選擇科目、Paper、年份並至少上傳試卷 PDF');
      return;
    }

    setLoading(true);
    setUploadError(null);

    try {
      const fullSubject = `${subject} - ${paperType}`;
      const fileExt = paperFile.name.split('.').pop() || 'pdf';
      const paperFileName = `${fullSubject}-${year}.${fileExt}`;

      // 上傳試卷 PDF
      const { error: paperUploadError } = await supabase.storage
        .from('past-papers')
        .upload(paperFileName, paperFile, { upsert: true });

      if (paperUploadError) throw paperUploadError;

      const { data: paperUrlData } = supabase.storage
        .from('past-papers')
        .getPublicUrl(paperFileName);

      if (!paperUrlData.publicUrl) throw new Error('無法取得試卷 URL');

      let markingUrl = null;
      if (markingFile) {
        const markingExt = markingFile.name.split('.').pop() || 'pdf';
        const markingFileName = `${fullSubject}-${year}-Marking.${markingExt}`;

        const { error: markingUploadError } = await supabase.storage
          .from('past-papers')
          .upload(markingFileName, markingFile, { upsert: true });

        if (markingUploadError) throw markingUploadError;

        const { data: markingUrlData } = supabase.storage
          .from('past-papers')
          .getPublicUrl(markingFileName);

        if (markingUrlData.publicUrl) {
          markingUrl = markingUrlData.publicUrl;
        }
      }

      // 插入資料庫
      const { error: insertError } = await supabase
        .from('past_papers')
        .insert([{
          subject: fullSubject,
          year,
          file_url: paperUrlData.publicUrl,
          marking_scheme_url: markingUrl,
        }]);

      if (insertError) throw insertError;

      // 清空表單
      setSubject('');
      setPaperType('');
      setYear('');
      setPaperFile(null);
      setMarkingFile(null);
      loadPapers();
      alert('上傳成功！');
    } catch (err: any) {
      console.error('上傳錯誤', err);
      setUploadError(err.message || '上傳失敗，請稍後再試');
    } finally {
      setLoading(false);
    }
  }

  async function toggleCompleted(id: string, completed: boolean) {
    const { error } = await supabase
      .from('past_papers')
      .update({ completed })
      .eq('id', id);

    if (error) {
      alert('更新狀態失敗：' + error.message);
    } else {
      loadPapers();
    }
  }

  // 分組邏輯（不變）
  const groupedPapers = papers.reduce((acc: Record<string, Paper[]>, paper: Paper) => {
    const subj = paper.subject || '未分類';
    if (!acc[subj]) acc[subj] = [];
    acc[subj].push(paper);
    return acc;
  }, {});

  useEffect(() => {
    const initialOpen: Record<string, boolean> = {};
    Object.keys(groupedPapers).forEach(subj => {
      initialOpen[subj] = true;
    });
    setOpenSubjects(initialOpen);
  }, [papers]);

  const toggleSubject = (subject: string) => {
    setOpenSubjects(prev => ({ ...prev, [subject]: !prev[subject] }));
  };

  return (
    <main className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8 text-center">過去試卷資料庫</h1>

      {/* 上傳表單 */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-10">
        <h2 className="text-xl font-semibold mb-4">上傳新試卷與評分標準</h2>

        {/* 科目下拉 */}
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full p-3 mb-3 border rounded focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">選擇科目</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Mathematics(Extended Module 2)">Mathematics(Extended Module 2)</option>
          <option value="Chemistry">Chemistry</option>
          <option value="Biology">Biology</option>
          <option value="Information, Communication and Technology">
            Information, Communication and Technology
          </option>
        </select>

        {/* Paper 選擇 */}
        <select
          value={paperType}
          onChange={(e) => setPaperType(e.target.value)}
          className="w-full p-3 mb-3 border rounded focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">選擇 Paper</option>
          <option value="Paper 1">Paper 1</option>
          <option value="Paper 2">Paper 2</option>
        </select>

        {/* 年份輸入 */}
        <input
          type="text"
          placeholder="年份（例如：2025）"
          value={year}
          onChange={(e) => setYear(e.target.value.trim())}
          className="w-full p-3 mb-3 border rounded focus:outline-none focus:ring-2 focus:ring-green-500"
        />

        {/* 試卷 PDF */}
        <div className="mb-3">
          <label className="block text-sm font-medium mb-1">試卷 PDF</label>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setPaperFile(e.target.files?.[0] || null)}
            className="w-full p-3 border rounded file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
          />
        </div>

        {/* 評分標準 PDF（可選） */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">評分標準 / Marking Scheme PDF（可選）</label>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setMarkingFile(e.target.files?.[0] || null)}
            className="w-full p-3 border rounded file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        <button
          onClick={handleUpload}
          disabled={loading}
          className="w-full bg-green-600 text-white py-3 rounded font-medium hover:bg-green-700 disabled:bg-gray-400 transition"
        >
          {loading ? '上傳中...' : '上傳試卷'}
        </button>

        {uploadError && <p className="mt-3 text-red-600 text-center">{uploadError}</p>}
      </div>

      {/* 列表部分（新增 Marking Scheme 連結） */}
      <h2 className="text-2xl font-semibold mb-6">試卷列表（按科目與年份）</h2>

      {loading && <p className="text-center text-gray-600">載入中...</p>}

      {Object.keys(groupedPapers).length === 0 && !loading && (
        <p className="text-center text-gray-500">還沒有試卷，請先上傳。</p>
      )}

      {Object.entries(groupedPapers).map(([subj, subjPapers]) => (
        <div key={subj} className="mb-8">
          <button
            onClick={() => toggleSubject(subj)}
            className="w-full text-left bg-gray-100 p-4 rounded-lg font-bold text-lg flex justify-between items-center hover:bg-gray-200 transition"
          >
            <span>{subj} ({subjPapers.length} 份)</span>
            <span>{openSubjects[subj] ? '▲' : '▼'}</span>
          </button>

          {openSubjects[subj] && (
            <div className="mt-3 space-y-4 pl-6 border-l-4 border-green-400">
              {subjPapers.map((paper) => (
                <div
                  key={paper.id}
                  className="bg-white p-4 rounded-lg shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center border border-gray-200 hover:border-green-300 transition gap-4"
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-lg">{paper.year ?? '未知年份'}</h4>
                    <div className="mt-1 space-y-1">
                      <a
                        href={paper.file_url ?? '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm block"
                      >
                        開啟試卷 PDF
                      </a>
                      {paper.marking_scheme_url ? (
                        <a
                          href={paper.marking_scheme_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-600 hover:underline text-sm block"
                        >
                          開啟評分標準 / Marking Scheme
                        </a>
                      ) : (
                        <span className="text-gray-500 text-sm block">尚未上傳評分標準</span>
                      )}
                    </div>
                  </div>

                  <label className="flex items-center cursor-pointer min-w-[120px] justify-end">
                    <input
                      type="checkbox"
                      checked={paper.completed}
                      onChange={(e) => toggleCompleted(paper.id, e.target.checked)}
                      className="mr-2 w-5 h-5 text-green-600 rounded border-gray-300 focus:ring-green-500"
                    />
                    <span className={paper.completed ? 'line-through text-gray-500' : 'text-gray-800'}>
                      已完成
                    </span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </main>
  );
}