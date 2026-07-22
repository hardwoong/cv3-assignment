/**
 * 환경변수 로딩.
 * dotenv 의존성을 추가하지 않고 Node 내장 process.loadEnvFile() 를 사용한다.
 *
 * 이 모듈이 import 되는 시점에 즉시 .env 를 읽는다. 이렇게 해야 아래 상수들이
 * 올바른 값으로 초기화된다. .env 파일이 없어도
 * 크래시하지 않아야 하므로 try/catch 로 감싼다.
 */
try {
  process.loadEnvFile();
} catch {
  // .env 파일이 없으면 process.env 에 이미 주입된 값을 그대로 사용한다.
}

export const PORT = Number(process.env.PORT) || 4000;

/**
 * 라방바 로그인 세션 쿠키(선택).
 * 값이 있으면 업스트림 요청에 실어 로그인 상태로 지표를 받아온다.
 * 없으면 마스킹 상태(지표 null)로 동작한다. 코드에 하드코딩하지 않는다.
 */
export const SESSION_COOKIE = process.env.SESSION_COOKIE || undefined;
