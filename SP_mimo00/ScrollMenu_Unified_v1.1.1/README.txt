스크롤 메뉴판 통합판 1.1 | 2027-01-02
미밍과 혜밍의 시트는 그대로 두고 독립 웹 앱 한 개와 HTML 한 개로 관리합니다.
기존 시트의 Code.gs를 덮어쓰지 마세요. 기존 챗봇, 변환기, 복사 메뉴와 onOpen은 각 시트에 남습니다.

1. 두 문서를 모두 읽을 수 있는 계정으로 https://script.google.com/ 에서 새 프로젝트를 만들고 Code.gs 내용을 넣습니다.
2. testMenus를 실행해 권한을 승인하고 실행 로그를 확인합니다. L1 체크를 해제한 상태에서 내보낸 시트 기준 panda 7페이지 153행, soop 3페이지 298행입니다. 시트 변경에 따라 수량은 달라집니다.
3. 배포 → 새 배포 → 웹 앱을 선택합니다. 로그인 없는 OBS에서 사용하려면 실행 주체를 본인, 액세스를 모든 사용자로 설정합니다. 이 경우 주소를 아는 사람이 두 방송의 활성 메뉴, 제목, 이미지 주소를 읽을 수 있습니다. 공개 가능한 내용인지 확인하세요.
4. 발급된 /exec 주소 뒤에 ?board=panda&mode=status 또는 ?board=soop&mode=status 를 붙여 로그인 없이 각각 board와 editMode가 나오는지 확인합니다. mode=data로 메뉴도 확인합니다.
5. index.html에서 YOUR_WEB_APP_EXEC_URL 한 곳을 쿼리 없는 /exec 전체 주소로 바꿉니다. 새 폴더 overlaylist/menu/index.html로 올리면 기존 방송 주소는 유지한 채 시험할 수 있습니다. 기존 font/PpuingPpuing.woff2와 icons/ 폴더를 유지하세요.
6. OBS 브라우저 소스 400×1080, 최초 로드 시 CODE!L1 해제
팬더티비 https://shiftyeyed98-pixel.github.io/overlaylist/menu/?board=panda
SOOP https://shiftyeyed98-pixel.github.io/overlaylist/menu/?board=soop
위 주소는 업로드 후 사용합니다. 기존 P_mimo00 또는 S_dign1461 폴더에 넣으면 폴더명으로도 선택됩니다. 명시한 board가 우선입니다. 문제가 있을 때는 기존 OBS 주소로 복귀하세요.
7. 이후 GAS 변경은 같은 프로젝트에서 배포 관리 → 수정 → 새 버전으로 반영합니다.

셀과 동작
DATA A 페이지(page1 등), B 제목, C 효과, D 제목 아이콘, E img 목록명 또는 웹 주소, F 갯수, G 시그명, H 각주, I 강조, J 아이콘, K 단가색, L 취소선, M 사용여부. N 이후는 읽지 않습니다. 종료일을 별도로 판정하지 않습니다.
img A 목록명과 C 링크를 연결합니다. CODE C2:Z2가 꺼진 페이지는 단가 왼쪽 아이콘을 숨깁니다.
CODE A1 제목, B1 배경, C1 반투명, D1 글자 효과, I1 제목 이동 시간(초), J1 방향. SOOP은 I1/J1이 비어 있어 정지합니다. 예로 50과 ⬅️를 입력할 수 있습니다.
L1 수정 잠금, N1 본문 한 바퀴 시간(초), Z1 방향. N1 공백·0 또는 Z1 공백은 정지합니다. R1 배율, U1/W1 상하 고정 너비.
C3:Z3 페이지 키, 5행 고정 여부, 6행 색상, 11행 top/bottom, 12행 제목 표시.
AB1 아이콘 외곽선 0~3, AD1 #RRGGBB, AF1 불투명도 0~1 또는 백분율. 없는 경우 1, #000000, 1. SOOP은 필요 시 AF열까지 확장 후 입력하세요.
두 시트에서 추출한 데이터로 GAS 응답 및 HTML 행 생성을 모의 시험했습니다. 실제 연결 스크립트, 웹 앱 배포, 외부 폰트·이미지 로드와 OBS 화면은 검증하지 않았습니다.

1.1 변경 및 선택 설치 안내
루트 Code.gs와 index.html만으로 메뉴판을 설치할 수 있습니다. 기존 독립형 1.0 사용자는 Code.gs만 교체해 새 버전 배포하면 됩니다. 기존 HTML의 GAS_URL을 유지하세요.
구형 DATA는 E 아이템이미지 열이 없고 K 취소선, L 사용여부입니다. 열 제목으로 자동 구분하며 불명확하면 오류로 보호합니다. MENU_USE_COLUMN은 두 시트에 공통 적용되므로 AUTO를 권장합니다.

SheetTools는 선택 사항입니다. 독립 웹 앱에 넣지 마세요. 시트의 확장 프로그램 → Apps Script에서 기존 파일을 백업하고 같은 역할의 파일 내용을 교체합니다. 기존 시트 내 메뉴 API Code.gs는 그대로 둡니다.
공통 3개 파일은 Copy_Paste.gs, Dialog.html, ScrollDirection.gs입니다. onOpen은 Copy_Paste.gs에 한 번만 둡니다.
팬더티비에만 PANDA_Converter.gs와 PANDA_Converter_UI.html을 추가합니다.
SOOP에만 Soop_Converter.gs와 SOOP_Converter_UI.html을 추가합니다. 기존 Soop_Converter_UI가 있다면 이름을 SOOP_Converter_UI로 맞추세요.
시트를 다시 열고 챗봇 탭에서 선택 영역 변환과 2열 미리보기를 확인하세요. 기존 시트 연동 확인은 시트 안의 원본 API를 검사합니다. 독립 메뉴판은 독립 프로젝트의 testMenus로 검사합니다.
setupMenuDirection은 C13:F13을 덮어쓰므로 기존 드롭다운이 있으면 실행할 필요가 없습니다.
첨부된 두 변환기의 글꼴과 정렬 로직은 따로 유지합니다. Google 대화상자 실행과 실제 셀 쓰기는 테스트하지 않았습니다.
