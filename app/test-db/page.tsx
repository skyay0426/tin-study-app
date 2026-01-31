'use client';

import { supabase } from '@/lib/supabaseClient';
import { useEffect, useState } from 'react';

export default function TestDb() {
  const [message, setMessage] = useState('正在測試連線...');

  useEffect(() => {
    async function checkConnection() {
  try {
    // Simple anon-safe test: Query a system view that's often accessible or just check health indirectly
    // Alternative: Use .from() on a public table if you have one, or just confirm client init
    const { data, error } = await supabase.from('pg_catalog.pg_settings').select('name').limit(1);

    if (error) {
      // Schema cache errors are ok — means connected but restricted access
      if (error.message.includes('schema cache') || error.message.includes('not found') || error.code === 'PGRST204') {
        setMessage('連線成功！Supabase 正常工作（系統表訪問受限，但連線與認證通過）');
      } else {
        setMessage(`查詢錯誤：${error.message}`);
        console.error('Supabase error:', error);
      }
    } else {
      setMessage('連線成功！Supabase 已正常工作。');
    }
  } catch (err: any) {
    setMessage(`初始化錯誤：${err.message || '未知錯誤'}`);
    console.error(err);
  }
}

    checkConnection();
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-50">
      <h1 className="text-4xl font-bold mb-8 text-blue-700">Supabase 連線測試</h1>
      <p className="text-2xl font-medium text-center px-4">
        {message}
      </p>
      <p className="mt-12 text-gray-600 text-sm">
        按 F12 開啟瀏覽器控制台查看詳細資訊
      </p>
      <a href="/" className="mt-8 text-blue-600 underline hover:text-blue-800">
        返回首頁
      </a>
    </main>
  );
}