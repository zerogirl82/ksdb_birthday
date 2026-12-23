// 공통 인원명단 전용 READ-ONLY Firebase 연결 모듈
// - 기존 앱 Firebase 앱/Firestore(src/lib/firebase.ts)는 절대 수정하지 않음
// - 같은 Firebase 프로젝트(deep-totality-x224x) 내 별도 Firestore 데이터베이스에 연결
// - 앱 인스턴스 이름을 "commonRoster"로 분리하여 기존 앱 로그인과 완전히 독립 동작
// - Firestore 쓰기 함수(setDoc/updateDoc/deleteDoc/addDoc/writeBatch)를 일절 import/호출하지 않음

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  getDocs,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CommonEmployee } from '../types';

export const COMMON_ROSTER_APP_NAME = 'commonRoster';
export const COMMON_ROSTER_DATABASE_ID = 'ai-studio-f83df984-1265-4af8-bf84-d6e4ec02af0d';
export const COMMON_ROSTER_COLLECTION = 'common_employees';
const DEFAULT_EMAIL_DOMAIN = '@ksdb.co.kr';

function getCommonRosterApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === COMMON_ROSTER_APP_NAME);
  if (existing) return existing;

  return initializeApp(
    {
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    },
    COMMON_ROSTER_APP_NAME
  );
}

const commonRosterApp = getCommonRosterApp();
const commonRosterAuth = getAuth(commonRosterApp);
const commonRosterDb = getFirestore(commonRosterApp, COMMON_ROSTER_DATABASE_ID);

// 이 기기에 로그인 상태 유지 (비밀번호는 코드나 DB에 저장하지 않음)
setPersistence(commonRosterAuth, browserLocalPersistence).catch((err) => {
  console.warn('commonRoster auth persistence warning:', err);
});

export function normalizePortalEmail(idOrEmail: string): string {
  const trimmed = idOrEmail.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) return trimmed;
  return `${trimmed}${DEFAULT_EMAIL_DOMAIN}`;
}

export function subscribeCommonRosterAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(commonRosterAuth, callback);
}

export function getCurrentCommonRosterUser(): User | null {
  return commonRosterAuth.currentUser;
}

export async function signInCommonRoster(idOrEmail: string, password: string): Promise<User> {
  const email = normalizePortalEmail(idOrEmail);
  if (!email) {
    throw new Error('아이디 또는 이메일을 입력해주세요.');
  }
  if (!password) {
    throw new Error('비밀번호를 입력해주세요.');
  }

  await setPersistence(commonRosterAuth, browserLocalPersistence);
  const credential = await signInWithEmailAndPassword(commonRosterAuth, email, password);
  return credential.user;
}

export async function signOutCommonRoster(): Promise<void> {
  await signOut(commonRosterAuth);
}

function toCleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val).trim();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as any).toDate === 'function') {
    const d: Date = (val as any).toDate();
    if (!isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
  }
  return String(val).trim();
}

/**
 * 공통 인원명단 컬렉션(common_employees)을 읽기 전용으로 조회합니다.
 * - 읽기에 실패하거나 결과가 0명이면 예외를 던져 아무것도 변경되지 않게 합니다.
 */
export async function fetchCommonEmployees(): Promise<CommonEmployee[]> {
  if (!commonRosterAuth.currentUser) {
    throw new Error('공통 인원 명단에 로그인되어 있지 않습니다. 먼저 [인원 명단 연결]을 진행해주세요.');
  }

  const snapshot = await getDocs(collection(commonRosterDb, COMMON_ROSTER_COLLECTION));

  if (snapshot.empty) {
    throw new Error('공통 인원 명단 조회 결과가 0명입니다. 기존 데이터를 보호하기 위해 아무것도 변경하지 않았습니다.');
  }

  const rows: CommonEmployee[] = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data() as Record<string, unknown>;
    rows.push({
      empNo: toCleanString(data.empNo),
      name: toCleanString(data.name),
      team: toCleanString(data.team),
      joinDate: toCleanString(data.joinDate),
      leaveDate: toCleanString(data.leaveDate),
      status: toCleanString(data.status),
    });
  });

  if (rows.length === 0) {
    throw new Error('공통 인원 명단 조회 결과가 0명입니다. 기존 데이터를 보호하기 위해 아무것도 변경하지 않았습니다.');
  }

  return rows;
}
