# 대한민국 비행 시뮬레이터

한반도 전체를 나는 무료 비행 시뮬레이터입니다. 설치 없이 브라우저에서 열립니다(컴퓨터, 안드로이드, 아이폰).

- 여객기, 화물기, 전용기, 전투기
- 도색 꾸미기: 스프레이, 붓, 글자로 직접 만들고 올려서 나눌 수 있습니다. 항공사 도색은 'korea 묶음'으로 한 번에 받습니다
- 실제 자료로 만든 지형, 도로, 건물, 공항, 항공로
- 자동조종, 자동 택싱, 계기 착륙 안내
- 함께 비행: 방을 만들어 초대 링크를 보내면 8명까지 같이 날고 채팅할 수 있습니다

처음 열 때 약 14 MB를 받고, 날아가는 동안 주변 자료를 더 받습니다. 와이파이에서 여는 것을 권합니다.

## 알아 두기

- 개인이 만든 무료 게임입니다. 광고도 판매도 없습니다.
- 건물은 OpenStreetMap에 등록된 것만 실제 위치입니다. 등록이 빈 곳은 실제 도로를 따라 지어낸 건물로 채웠고, 높이도 많은 부분이 짐작이라 실제와 다릅니다.
- 함께 비행을 쓰면 이름, 비행기 위치, 채팅이 중계 서버(Cloudflare)를 거쳐 같은 방 사람에게 전달됩니다. 채팅은 저장하지 않습니다. 개인정보는 쓰지 마세요.
- 도색 올리기는 지금 잠시 막아 두었습니다. 꾸미기와 받기는 됩니다.
- 도색을 올리면 도색 이름, 만든 사람 별명, 그림이 서버(Cloudflare)에 저장되어 누구나 받을 수 있습니다. IP 주소는 저장하지 않고, 겹친 신고를 가리기 위한 짧은 암호화 표시만 남깁니다. 직접 만든 것만 올려 주세요. 세 사람이 신고하면 목록에서 내려갑니다.
- 권리를 침해한 도색이나 자료가 있으면 이 저장소의 Issues에 알려 주세요. 확인하고 내리겠습니다.
- 실제 비행이나 훈련에 사용할 수 없습니다.
- 항공사와 공군 도색은 근사 표현이며, 각 회사나 기관과 관련이 없고 승인받은 것도 아닙니다. 상표는 각 소유자의 것입니다.

## 자료 출처

| 내용 | 출처 | 조건 |
|---|---|---|
| 공항, 도로, 철도, 강, 건물 | © [OpenStreetMap](https://www.openstreetmap.org/copyright) 기여자 ([Geofabrik](https://download.geofabrik.de) 추출본, 2026년 12월) | ODbL 1.0 |
| 층수가 없는 건물의 높이 | [GHS-BUILT-H R2023A](https://human-settlement.emergency.copernicus.eu/ghs_buH2023.php) (Pesaresi, Politis, European Commission Joint Research Centre, 2023, [doi:10.2905/85005901-3A49-48DD-9D19-6261354F56FE](https://doi.org/10.2905/85005901-3A49-48DD-9D19-6261354F56FE)) | CC BY 4.0 |
| 도시, 숲, 물 | © ESA WorldCover project 2021, Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium | CC BY 4.0 |
| 고도 | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen). SRTM과 GMTED2010은 U.S. Geological Survey, ETOPO1은 U.S. National Oceanic and Atmospheric Administration 제공 | 각 원자료 조건 |
| 항공로 | 국토교통부 [항공정보간행물(AIP)](https://aim.koca.go.kr) ENR 3.3, 2025년 5월 1일판 | 재이용 조건 확인 중 |
| 공항별 주기 비행기 비율 | [한국공항공사](https://www.airport.co.kr) 운항스케줄, 2026년 12월 25일 | 재이용 조건 확인 중 |
| 항공사 보유 기종 | [위키백과](https://ko.wikipedia.org) 각 항공사 문서, 2026년 12월 | CC BY-SA 4.0 |
| 3D 엔진 | [three.js](https://threejs.org) | MIT (`lib/LICENSE`) |

`data/`의 자료는 게임용으로 단순화하고 다시 가공한 것입니다. OpenStreetMap에서 만든 자료(`airports.json`, `roads/`, `bld/` 등)는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)에 따라 쓸 수 있습니다. `bld/`를 쓸 때는 GHS-BUILT-H와 ESA WorldCover의 출처도 함께 적어 주세요.
