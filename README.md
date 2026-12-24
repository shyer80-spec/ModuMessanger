# ModuMessanger

회사 직원용 웹 메신저입니다. Android, iPhone, PC 브라우저에서 열고, 홈 화면에 추가하면 앱처럼 실행됩니다.

## 기능

- 로그인과 사용자 언어 설정
- 1:1 대화와 그룹 대화
- 보낸 메시지를 받는 사람 언어로 자동 번역
- 읽음 표시, 입력 중 표시, 날짜 구분, 최신 메시지로 스크롤

번역은 이 서버의 기존 AI `POST /v1/translate`를 사용합니다.

## 우분투 서버 실행

기존 Docker가 있는 우분투 서버에서 `/srv/apps/modu-messanger`에 두고 실행합니다.

```bash
appsctl start modu-messanger
```

- 웹/API: `http://192.168.86.220:8080`
- 공개 호스트: `https://messenger.starblab.com`
- 번역 AI 외부 경로: `http://192.168.86.220:8092`

우분투 Caddy(`/srv/apps/apt-mgmt/infra/caddy/Caddyfile`)에 `messenger.starblab.com` 사이트를 추가했습니다. 이 호스트는 `modu-messanger-app-1:8080`으로 프록시합니다. `mgmtapt.starblab.com` 사이트 블록은 그대로입니다.

Cloudflare 터널 Public Hostname에 아래를 추가해야 공개 HTTPS가 열립니다. DNS와 터널은 서버에서 바꾸지 않습니다.

| 항목 | 값 |
| --- | --- |
| Hostname | `messenger.starblab.com` |
| Service URL | `https://localhost:443` |
| Origin server name | `messenger.starblab.com` |

기존 apt_mgmt 번역 AI는 호스트 `127.0.0.1:8090`에만 열려 있습니다. 이 앱은 Docker 네트워크 `apt_internal`의 `ai:8090`에 붙고, `8092`로 같은 AI를 외부에 연결합니다.

## 계정

처음 기동하면 예시 계정 `kim`, `lan`, `john`이 만들어집니다. 관리자 아이디는 `yhbang`입니다.

새 사용자는 가입요청을 보내고, 관리자가 계정관리에서 허가해야 로그인할 수 있습니다. 관리자는 사용중지, 삭제, 비밀번호 초기화를 할 수 있습니다. 초기화 비밀번호로 로그인하면 바로 새 비밀번호를 설정합니다.
