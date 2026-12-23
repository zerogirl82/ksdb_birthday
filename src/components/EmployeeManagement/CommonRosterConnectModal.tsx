import React, { useState, useEffect } from 'react';
import { X, Link2, Lock, User, AlertCircle } from 'lucide-react';
import { normalizePortalEmail, signInCommonRoster } from '../../lib/commonRoster';

interface CommonRosterConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnected: () => void;
}

function getAuthErrorMessage(err: any): string {
  const code = err?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return '아이디(이메일) 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/invalid-email':
      return '올바른 이메일 형식이 아닙니다.';
    case 'auth/too-many-requests':
      return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해주세요.';
    case 'auth/network-request-failed':
      return '네트워크 연결을 확인해주세요.';
    case 'auth/user-disabled':
      return '비활성화된 계정입니다. 포털 관리자에게 문의하세요.';
    case 'auth/operation-not-allowed':
      return '이메일·비밀번호 로그인이 활성화되어 있지 않습니다.';
    default:
      return err?.message || '인원 명단 연결에 실패했습니다.';
  }
}

export const CommonRosterConnectModal: React.FC<CommonRosterConnectModalProps> = ({
  isOpen,
  onClose,
  onConnected,
}) => {
  const [idInput, setIdInput] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPassword('');
      setError(null);
      setLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const trimmed = idInput.trim();
  const resolvedEmail = normalizePortalEmail(trimmed);
  const showEmailPreview = Boolean(trimmed && !trimmed.includes('@'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await signInCommonRoster(idInput, password);
      setPassword('');
      onConnected();
      onClose();
    } catch (err: any) {
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white w-full max-w-md rounded-lg shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-600 border border-blue-200/60 flex items-center justify-center">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">인원 명단 연결</h3>
              <p className="text-[11px] text-slate-500">
                업무 포털 &ldquo;인원 관리&rdquo; 공통 명단 읽기 전용 연결
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-md text-xs text-blue-800 leading-relaxed">
            업무 포털 인원 관리와 같은 계정으로 로그인하세요.
            <br />
            아이디만 입력하면 <strong className="font-mono">@ksdb.co.kr</strong>이 자동으로 붙습니다.
          </div>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              포털 아이디 또는 이메일
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                autoFocus
                autoComplete="username"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                placeholder="예: hong 또는 hong@ksdb.co.kr"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>
            {showEmailPreview && (
              <p className="mt-1 text-[11px] text-slate-500 font-mono">
                로그인 계정: {resolvedEmail}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              비밀번호
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="비밀번호 입력"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600 focus:bg-white transition-all"
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              로그인 상태는 이 기기에 유지되며, 비밀번호는 저장되지 않습니다.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md shadow-xs transition-all cursor-pointer"
            >
              {loading ? '연결 중...' : '연결하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
