/* 한국어문회 한자능력검정시험 8급 배정한자 50자 — 데이터 및 문제 생성 로직 */
"use strict";

const CATEGORIES = [
  { key: "all",    label: "전체",      hint: "50자 모두" },
  { key: "num",    label: "숫자",      hint: "수와 단위" },
  { key: "family", label: "가족·사람", hint: "사람과 가족" },
  { key: "nature", label: "자연·방위", hint: "자연과 방향" },
  { key: "school", label: "학교·나라", hint: "배움과 나라" },
  { key: "shape",  label: "모양·위치", hint: "크기와 자리" }
];

const HANJA = [
  {
    "ch": "校", "hun": "학교 교", "radical": "木", "radicalHun": "나무 목", "radicalStrokes": 4,
    "strokes": 10, "cat": "school",
    "words": [["學校", "학교"], ["校門", "교문"], ["校長", "교장"]],
    "note": "木(나무) + 交(사귈 교) — 나무로 지은 배움터."
  },
  {
    "ch": "敎", "hun": "가르칠 교", "radical": "攵", "radicalHun": "칠 복", "radicalStrokes": 4,
    "strokes": 11, "cat": "school",
    "words": [["敎育", "교육"], ["敎室", "교실"], ["敎師", "교사"]],
    "note": "攵(칠 복)은 손으로 가르치는 모양을 나타내요."
  },
  {
    "ch": "九", "hun": "아홉 구", "radical": "乙", "radicalHun": "새 을", "radicalStrokes": 1,
    "strokes": 2, "cat": "num",
    "words": [["九月", "구월"], ["九日", "구일"], ["九九", "구구"]],
    "note": "한 획을 굽혀 그은 모양에서 '아홉'이 되었어요."
  },
  {
    "ch": "國", "hun": "나라 국", "radical": "囗", "radicalHun": "큰 입 구", "radicalStrokes": 3,
    "strokes": 11, "cat": "school",
    "words": [["國家", "국가"], ["韓國", "한국"], ["國民", "국민"]],
    "note": "囗(에워쌀 위) 안에 或(혹)을 넣어 경계 지은 나라."
  },
  {
    "ch": "軍", "hun": "군사 군", "radical": "車", "radicalHun": "수레 차", "radicalStrokes": 7,
    "strokes": 9, "cat": "school",
    "words": [["軍隊", "군대"], ["軍人", "군인"], ["海軍", "해군"]],
    "note": "수레(車)를 모아 진을 친 데서 '군대'가 되었어요."
  },
  {
    "ch": "金", "hun": "쇠 금 / 성 김", "radical": "金", "radicalHun": "쇠 금", "radicalStrokes": 8,
    "strokes": 8, "cat": "nature",
    "words": [["金曜日", "금요일"], ["金屬", "금속"], ["現金", "현금"]],
    "note": "성(姓)으로 쓸 때는 '김'으로 읽어요."
  },
  {
    "ch": "南", "hun": "남녘 남", "radical": "十", "radicalHun": "열 십", "radicalStrokes": 2,
    "strokes": 9, "cat": "nature",
    "words": [["南門", "남문"], ["南北", "남북"], ["南韓", "남한"]],
    "note": "해가 가장 높이 뜨는 쪽, 남쪽을 가리켜요."
  },
  {
    "ch": "女", "hun": "계집 녀", "radical": "女", "radicalHun": "계집 녀", "radicalStrokes": 3,
    "strokes": 3, "cat": "family",
    "words": [["女子", "여자"], ["女性", "여성"], ["女學生", "여학생"]],
    "note": "두 손을 모으고 앉은 사람의 모양을 본뜬 글자예요."
  },
  {
    "ch": "年", "hun": "해 년", "radical": "干", "radicalHun": "방패 간", "radicalStrokes": 3,
    "strokes": 6, "cat": "nature",
    "words": [["學年", "학년"], ["新年", "신년"], ["少年", "소년"]],
    "note": "곡식이 한 번 여무는 기간이 '해'가 되었어요."
  },
  {
    "ch": "大", "hun": "큰 대", "radical": "大", "radicalHun": "큰 대", "radicalStrokes": 3,
    "strokes": 3, "cat": "shape",
    "words": [["大小", "대소"], ["大人", "대인"], ["大字", "대자"]],
    "note": "팔다리를 벌린 사람의 큰 모양을 본떴어요."
  },
  {
    "ch": "東", "hun": "동녘 동", "radical": "木", "radicalHun": "나무 목", "radicalStrokes": 4,
    "strokes": 8, "cat": "nature",
    "words": [["東門", "동문"], ["東西", "동서"], ["東海", "동해"]],
    "note": "해가 나무 사이로 떠오르는 쪽, 동쪽이에요."
  },
  {
    "ch": "六", "hun": "여섯 륙(육)", "radical": "八", "radicalHun": "여덟 팔", "radicalStrokes": 2,
    "strokes": 4, "cat": "num",
    "words": [["六月", "유월"], ["六日", "육일"], ["十六", "십육"]],
    "note": "六月은 '유월'로 읽는 것이 표준이에요."
  },
  {
    "ch": "萬", "hun": "일만 만", "radical": "禸", "radicalHun": "짐승 발자국 유", "radicalStrokes": 4,
    "strokes": 12, "cat": "num",
    "words": [["萬一", "만일"], ["萬歲", "만세"], ["千萬", "천만"]],
    "note": "禸(짐승 발자국)부에 들어가는 드문 부수 글자예요."
  },
  {
    "ch": "母", "hun": "어미 모", "radical": "毋", "radicalHun": "말 무", "radicalStrokes": 4,
    "strokes": 5, "cat": "family",
    "words": [["父母", "부모"], ["祖母", "조모"], ["母國", "모국"]],
    "note": "부수는 毋(말 무)부예요. 女와 헷갈리지 마세요."
  },
  {
    "ch": "木", "hun": "나무 목", "radical": "木", "radicalHun": "나무 목", "radicalStrokes": 4,
    "strokes": 4, "cat": "nature",
    "words": [["木曜日", "목요일"], ["木材", "목재"], ["樹木", "수목"]],
    "note": "줄기와 가지, 뿌리를 그린 나무의 모양이에요."
  },
  {
    "ch": "門", "hun": "문 문", "radical": "門", "radicalHun": "문 문", "radicalStrokes": 8,
    "strokes": 8, "cat": "school",
    "words": [["大門", "대문"], ["校門", "교문"], ["入門", "입문"]],
    "note": "양쪽으로 열리는 문의 모양을 그대로 본떴어요."
  },
  {
    "ch": "民", "hun": "백성 민", "radical": "氏", "radicalHun": "성씨 씨", "radicalStrokes": 4,
    "strokes": 5, "cat": "family",
    "words": [["國民", "국민"], ["民族", "민족"], ["人民", "인민"]],
    "note": "부수는 氏(성씨)부예요. 옥편에서 氏부에서 찾아요."
  },
  {
    "ch": "白", "hun": "흰 백", "radical": "白", "radicalHun": "흰 백", "radicalStrokes": 5,
    "strokes": 5, "cat": "nature",
    "words": [["白人", "백인"], ["白紙", "백지"], ["黑白", "흑백"]],
    "note": "해의 밝은 빛에서 '희다'는 뜻이 생겼어요."
  },
  {
    "ch": "父", "hun": "아비 부", "radical": "父", "radicalHun": "아비 부", "radicalStrokes": 4,
    "strokes": 4, "cat": "family",
    "words": [["父母", "부모"], ["祖父", "조부"], ["父親", "부친"]],
    "note": "손에 도끼를 든 가장의 모습이었어요."
  },
  {
    "ch": "北", "hun": "북녘 북 / 달아날 배", "radical": "匕", "radicalHun": "비수 비", "radicalStrokes": 2,
    "strokes": 5, "cat": "nature",
    "words": [["北方", "북방"], ["南北", "남북"], ["北韓", "북한"]],
    "note": "敗北(패배)처럼 '달아날 배'로도 읽어요."
  },
  {
    "ch": "四", "hun": "넉 사", "radical": "囗", "radicalHun": "큰 입 구", "radicalStrokes": 3,
    "strokes": 5, "cat": "num",
    "words": [["四月", "사월"], ["四方", "사방"], ["四寸", "사촌"]],
    "note": "囗 안에 八을 넣어 네 방향으로 나뉜 모양이에요."
  },
  {
    "ch": "山", "hun": "메 산", "radical": "山", "radicalHun": "뫼 산", "radicalStrokes": 3,
    "strokes": 3, "cat": "nature",
    "words": [["山水", "산수"], ["登山", "등산"], ["高山", "고산"]],
    "note": "봉우리 세 개가 솟은 산의 모양이에요."
  },
  {
    "ch": "三", "hun": "석 삼", "radical": "一", "radicalHun": "한 일", "radicalStrokes": 1,
    "strokes": 3, "cat": "num",
    "words": [["三月", "삼월"], ["三寸", "삼촌"], ["三角", "삼각"]],
    "note": "가로획 세 개로 셋을 나타냈어요."
  },
  {
    "ch": "生", "hun": "날 생", "radical": "生", "radicalHun": "날 생", "radicalStrokes": 5,
    "strokes": 5, "cat": "family",
    "words": [["生日", "생일"], ["學生", "학생"], ["先生", "선생"]],
    "note": "풀싹이 땅을 뚫고 나오는 모양에서 '태어나다'가 되었어요."
  },
  {
    "ch": "西", "hun": "서녘 서", "radical": "襾", "radicalHun": "덮을 아", "radicalStrokes": 6,
    "strokes": 6, "cat": "nature",
    "words": [["西洋", "서양"], ["東西", "동서"], ["西門", "서문"]],
    "note": "부수는 襾(덮을 아)부예요. 새가 둥지에 드는 모양에서 서쪽이 되었어요."
  },
  {
    "ch": "先", "hun": "먼저 선", "radical": "儿", "radicalHun": "어진 사람 인", "radicalStrokes": 2,
    "strokes": 6, "cat": "shape",
    "words": [["先生", "선생"], ["先輩", "선배"], ["優先", "우선"]],
    "note": "사람(儿)이 앞서 간다는 뜻이에요."
  },
  {
    "ch": "小", "hun": "작을 소", "radical": "小", "radicalHun": "작을 소", "radicalStrokes": 3,
    "strokes": 3, "cat": "shape",
    "words": [["大小", "대소"], ["小學生", "소학생"], ["中小", "중소"]],
    "note": "작은 점 세 개로 '작다'를 나타냈어요."
  },
  {
    "ch": "水", "hun": "물 수", "radical": "水", "radicalHun": "물 수", "radicalStrokes": 4,
    "strokes": 4, "cat": "nature",
    "words": [["水曜日", "수요일"], ["山水", "산수"], ["海水", "해수"]],
    "note": "흐르는 물줄기의 모양을 본떴어요."
  },
  {
    "ch": "室", "hun": "집 실", "radical": "宀", "radicalHun": "갓머리", "radicalStrokes": 3,
    "strokes": 9, "cat": "school",
    "words": [["敎室", "교실"], ["居室", "거실"], ["地下室", "지하실"]],
    "note": "宀(지붕) 아래 至(이를 지)가 있는 방."
  },
  {
    "ch": "十", "hun": "열 십", "radical": "十", "radicalHun": "열 십", "radicalStrokes": 2,
    "strokes": 2, "cat": "num",
    "words": [["十月", "시월"], ["十日", "십일"], ["十字", "십자"]],
    "note": "十月은 '시월'로 읽어요. 가로와 세로가 만나 열을 이뤄요."
  },
  {
    "ch": "五", "hun": "다섯 오", "radical": "二", "radicalHun": "두 이", "radicalStrokes": 2,
    "strokes": 4, "cat": "num",
    "words": [["五月", "오월"], ["五日", "오일"], ["五寸", "오촌"]],
    "note": "부수는 二(두 이)부예요."
  },
  {
    "ch": "王", "hun": "임금 왕", "radical": "玉", "radicalHun": "구슬 옥", "radicalStrokes": 5,
    "strokes": 4, "cat": "school",
    "words": [["王國", "왕국"], ["國王", "국왕"], ["王子", "왕자"]],
    "note": "부수는 玉(구슬 옥)부예요. 하늘·땅·사람을 꿴 막대가 왕."
  },
  {
    "ch": "外", "hun": "바깥 외", "radical": "夕", "radicalHun": "저녁 석", "radicalStrokes": 3,
    "strokes": 5, "cat": "shape",
    "words": [["外國", "외국"], ["外出", "외출"], ["海外", "해외"]],
    "note": "저녁(夕)과 점(卜)이 합쳐 '바깥'이 되었어요."
  },
  {
    "ch": "月", "hun": "달 월", "radical": "月", "radicalHun": "달 월", "radicalStrokes": 4,
    "strokes": 4, "cat": "nature",
    "words": [["月曜日", "월요일"], ["正月", "정월"], ["滿月", "만월"]],
    "note": "초승달의 모양을 본뜬 글자예요."
  },
  {
    "ch": "二", "hun": "두 이", "radical": "二", "radicalHun": "두 이", "radicalStrokes": 2,
    "strokes": 2, "cat": "num",
    "words": [["二月", "이월"], ["二十", "이십"], ["二等", "이등"]],
    "note": "가로획 두 개로 둘을 나타냈어요."
  },
  {
    "ch": "人", "hun": "사람 인", "radical": "人", "radicalHun": "사람 인", "radicalStrokes": 2,
    "strokes": 2, "cat": "family",
    "words": [["人間", "인간"], ["人物", "인물"], ["本人", "본인"]],
    "note": "옆으로 선 사람의 모습을 본떴어요."
  },
  {
    "ch": "一", "hun": "한 일", "radical": "一", "radicalHun": "한 일", "radicalStrokes": 1,
    "strokes": 1, "cat": "num",
    "words": [["一月", "일월"], ["一等", "일등"], ["一日", "일일"]],
    "note": "가로획 하나로 하나를 나타내는 가장 단순한 글자."
  },
  {
    "ch": "日", "hun": "날 일", "radical": "日", "radicalHun": "날 일", "radicalStrokes": 4,
    "strokes": 4, "cat": "nature",
    "words": [["日曜日", "일요일"], ["生日", "생일"], ["日本", "일본"]],
    "note": "해의 둥근 모양을 네모로 그렸어요."
  },
  {
    "ch": "長", "hun": "긴 장", "radical": "長", "radicalHun": "긴 장", "radicalStrokes": 8,
    "strokes": 8, "cat": "shape",
    "words": [["校長", "교장"], ["會長", "회장"], ["長官", "장관"]],
    "note": "머리카락이 길게 늘어진 노인의 모습에서 '길다'가 되었어요."
  },
  {
    "ch": "弟", "hun": "아우 제", "radical": "弓", "radicalHun": "활 궁", "radicalStrokes": 3,
    "strokes": 7, "cat": "family",
    "words": [["兄弟", "형제"], ["弟子", "제자"]],
    "note": "부수는 弓(활 궁)부예요. 실을 감는 모양에서 아우가 되었어요."
  },
  {
    "ch": "中", "hun": "가운데 중", "radical": "丨", "radicalHun": "뚫을 곤", "radicalStrokes": 1,
    "strokes": 4, "cat": "shape",
    "words": [["中國", "중국"], ["中心", "중심"], ["中學校", "중학교"]],
    "note": "부수는 丨(뚫을 곤)부예요. 깃대가 한가운데 꽂힌 모양."
  },
  {
    "ch": "靑", "hun": "푸를 청", "radical": "靑", "radicalHun": "푸를 청", "radicalStrokes": 8,
    "strokes": 8, "cat": "nature",
    "words": [["靑少年", "청소년"], ["靑春", "청춘"], ["靑山", "청산"]],
    "note": "우물(井) 위에 난 푸른 풀에서 온 글자예요."
  },
  {
    "ch": "寸", "hun": "마디 촌", "radical": "寸", "radicalHun": "마디 촌", "radicalStrokes": 3,
    "strokes": 3, "cat": "num",
    "words": [["三寸", "삼촌"], ["寸數", "촌수"]],
    "note": "손목에서 한 마디 떨어진 곳을 가리키는 길이 단위."
  },
  {
    "ch": "七", "hun": "일곱 칠", "radical": "一", "radicalHun": "한 일", "radicalStrokes": 1,
    "strokes": 2, "cat": "num",
    "words": [["七月", "칠월"], ["七十", "칠십"]],
    "note": "부수는 一(한 일)부예요. 十을 끊어 놓은 모양이에요."
  },
  {
    "ch": "土", "hun": "흙 토", "radical": "土", "radicalHun": "흙 토", "radicalStrokes": 3,
    "strokes": 3, "cat": "nature",
    "words": [["土地", "토지"], ["土曜日", "토요일"], ["國土", "국토"]],
    "note": "땅 위에 흙이 쌓인 모양을 본떴어요."
  },
  {
    "ch": "八", "hun": "여덟 팔", "radical": "八", "radicalHun": "여덟 팔", "radicalStrokes": 2,
    "strokes": 2, "cat": "num",
    "words": [["八月", "팔월"], ["八十", "팔십"], ["八道", "팔도"]],
    "note": "양쪽으로 갈라지는 모양에서 '나누다'의 뜻도 있어요."
  },
  {
    "ch": "學", "hun": "배울 학", "radical": "子", "radicalHun": "아들 자", "radicalStrokes": 3,
    "strokes": 16, "cat": "school",
    "words": [["學校", "학교"], ["學生", "학생"], ["學習", "학습"]],
    "note": "8급 50자에서 韓(17획) 다음으로 획수가 많은 글자예요(16획)."
  },
  {
    "ch": "韓", "hun": "한국 한", "radical": "韋", "radicalHun": "가죽 위", "radicalStrokes": 9,
    "strokes": 17, "cat": "school",
    "words": [["韓國", "한국"], ["大韓民國", "대한민국"], ["韓半島", "한반도"]],
    "note": "8급 50자 가운데 획수가 가장 많아요(17획)."
  },
  {
    "ch": "兄", "hun": "형 형", "radical": "儿", "radicalHun": "어진 사람 인", "radicalStrokes": 2,
    "strokes": 5, "cat": "family",
    "words": [["兄弟", "형제"], ["長兄", "장형"]],
    "note": "입(口)과 다리(儿)로 이루어져 위에 선 사람, 곧 형."
  },
  {
    "ch": "火", "hun": "불 화", "radical": "火", "radicalHun": "불 화", "radicalStrokes": 4,
    "strokes": 4, "cat": "nature",
    "words": [["火曜日", "화요일"], ["火山", "화산"], ["火力", "화력"]],
    "note": "타오르는 불꽃의 모양을 그대로 옮겼어요."
  }
];

/* ---------- 6살 눈높이 예문 (우리말 [ ]에 맞는 한자 고르기) ----------
   word: [ ] 안에 든 우리말, text: 문제로 보여 줄 문장, except: 정답과 헷갈리는 글자 */
const EASY_SENT = {
  "校": { word: "학교",   text: "동생과 함께 [학교]에 갔어요." },
  "敎": { word: "가르쳐", text: "선생님이 우리에게 글자를 [가르쳐] 주세요." },
  "九": { word: "아홉",   text: "숫자 [아홉]은 열보다 하나 작아요." },
  "國": { word: "나라",   text: "우리 [나라]를 사랑해요.", except: ["韓"] },
  "軍": { word: "군사",   text: "옛날 할아버지는 [군사]였대요." },
  "金": { word: "쇠",     text: "[쇠]로 만든 못은 아주 단단해요." },
  "南": { word: "남쪽",   text: "따뜻한 [남쪽]으로 제비가 날아갔어요." },
  "女": { word: "여자",   text: "[여자] 아이가 예쁜 꽃을 들고 있어요." },
  "年": { word: "해",     text: "설날에는 새 [해]를 맞이해요." },
  "大": { word: "큰",     text: "코끼리는 [큰] 동물이에요." },
  "東": { word: "동쪽",   text: "아침 해는 [동쪽]에서 떠올라요." },
  "六": { word: "여섯",   text: "사과가 [여섯] 개 남았어요." },
  "萬": { word: "일만",   text: "저금통에 [일만] 원을 모았어요." },
  "母": { word: "엄마",   text: "[엄마]가 나를 꼭 안아 주셨어요." },
  "木": { word: "나무",   text: "숲에는 [나무]가 아주 많아요." },
  "門": { word: "문",     text: "마당 [문]을 활짝 열었어요." },
  "民": { word: "백성",   text: "[백성]들은 임금님께 고개 숙여 인사했어요.", except: ["王"] },
  "白": { word: "하얀",   text: "[하얀] 눈이 소복소복 내려요." },
  "父": { word: "아빠",   text: "[아빠]가 나를 어깨에 태워 주셨어요." },
  "北": { word: "북쪽",   text: "추운 [북쪽]에서 찬 바람이 불어와요." },
  "四": { word: "네",     text: "책상 다리에 바퀴가 [네] 개 달려 있어요." },
  "山": { word: "산",     text: "높은 [산]에 올라가서 크게 소리쳤어요." },
  "三": { word: "세",     text: "양초 [세] 개를 켜고 생일을 축하했어요." },
  "生": { word: "태어났어요", text: "아기 새가 알에서 [태어났어요]." },
  "西": { word: "서쪽",   text: "해가 [서쪽]으로 넘어가요." },
  "先": { word: "먼저",   text: "줄을 설 때는 [먼저] 온 사람이 앞에 서요." },
  "小": { word: "작아요", text: "개미는 아주 [작아요]." },
  "水": { word: "물",     text: "목이 말라서 [물]을 벌컥 마셨어요." },
  "室": { word: "집",     text: "우리 [집]에는 방이 세 개 있어요." },
  "十": { word: "열",     text: "손가락은 모두 [열] 개예요." },
  "五": { word: "다섯",   text: "한 손에는 손가락이 [다섯] 개 있어요." },
  "王": { word: "임금님", text: "옛날에는 [임금님]이 나라를 다스렸어요.", except: ["民"] },
  "外": { word: "바깥",   text: "비가 와서 [바깥]에 나가지 못했어요." },
  "月": { word: "달",     text: "밤하늘에 둥근 [달]이 떴어요." },
  "二": { word: "두",     text: "사과가 [두] 개 남았어요." },
  "人": { word: "사람",   text: "착한 [사람]이 길 잃은 강아지를 도와줬어요." },
  "一": { word: "한",     text: "지우개가 [한] 개뿐이었어요." },
  "日": { word: "해",     text: "아침 [해]가 떠오르자 바다 물결이 반짝거렸습니다." },
  "長": { word: "긴",     text: "기린은 목이 아주 [긴] 동물이에요." },
  "弟": { word: "동생",   text: "내 [동생]은 장난을 좋아해요." },
  "中": { word: "가운데", text: "상자 [가운데]에 선물이 들어 있어요." },
  "靑": { word: "푸른",   text: "[푸른] 하늘이 높이 펼쳐졌어요." },
  "寸": { word: "마디",   text: "팔을 펴고 손목에서 한 [마디]만큼 재어 보았어요." },
  "七": { word: "일곱",   text: "무지개 색깔은 [일곱] 가지예요." },
  "土": { word: "흙",     text: "화분에 [흙]을 가득 담았어요." },
  "八": { word: "여덟",   text: "문어의 다리는 [여덟] 개예요." },
  "學": { word: "배워요", text: "우리는 학교에서 글자를 [배워요]." },
  "韓": { word: "한국",   text: "우리 [한국] 사람들은 김치를 좋아해요.", except: ["國"] },
  "兄": { word: "형",     text: "나보다 나이가 많은 [형]이 있어요." },
  "火": { word: "불",     text: "캠프파이어에서 [불]이 활활 타올랐어요." }
};

/* ---------- 문제 생성 (순수 로직) ---------- */

const ALL_WORDS = [];
HANJA.forEach(function (h) {
  h.words.forEach(function (w) {
    ALL_WORDS.push({ word: w[0], read: w[1], owner: h.ch, hun: h.hun });
  });
});

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/* easy(쉬움 · 6살 맞춤)에는 □ 빈칸 문제가 절대 섞이지 않는다 */
const TYPE_CYCLE = {
  easy: ["hun", "hanja", "read", "sentence"],
  hard: ["hun", "hanja", "read", "blank"]
};

/* "쇠 금 / 성 김" → { hun: "쇠", eum: "금" } */
function hunParts(hun) {
  const first = String(hun).split(" / ")[0].split(" ");
  return { hun: first[0] || "", eum: first[1] || "" };
}

function byScore(list) {
  return list.slice().sort(function (a, b) { return (b.score - a.score) || (a.rand - b.rand); });
}

/* 한자 보기 — 같은 부수(모양이 비슷)·같은 음의 함정은 뒤로 미룬다 */
function hanjaChoices(h, n, filter) {
  const a = hunParts(h.hun);
  const pool = HANJA.filter(function (x) {
    if (x.ch === h.ch || x.hun === h.hun) return false;
    return filter ? filter(x) : true;
  });
  const scored = shuffle(pool).map(function (x, i) {
    const p = hunParts(x.hun);
    let score = 0;
    if (x.radical === h.radical) score -= 3;
    if (p.hun === a.hun) score -= 4;   // 훈이 같은 글자(날 생 / 날 일)는 보기에 두지 않는다
    if (p.eum && a.eum && p.eum === a.eum) score -= 2;
    if (x.strokes === h.strokes) score -= 1;
    if (x.cat === h.cat) score += 1;
    return { ch: x.ch, score: score, rand: i };
  });
  return byScore(scored).slice(0, n).map(function (o) { return o.ch; });
}

/* 훈음 보기 — 훈이 같은 글자(날 생 / 날 일)는 정답이 둘이 되므로 빼고, 음이 겹치는 보기는 뒤로 */
function hunChoices(h, n) {
  const a = hunParts(h.hun);
  const seen = {};
  seen[h.hun] = true;
  const scored = shuffle(HANJA).map(function (x, i) {
    const p = hunParts(x.hun);
    let score = 0;
    if (p.hun === a.hun) score -= 5;
    if (p.eum && a.eum && p.eum === a.eum) score -= 2;
    if (x.cat === h.cat) score += 1;
    return { v: x.hun, score: score, rand: i };
  });
  const out = [];
  byScore(scored).forEach(function (o) {
    if (out.length >= n || seen[o.v] || o.score <= -5) return;
    seen[o.v] = true;
    out.push(o.v);
  });
  return out;
}

/* 한자어 독음 보기 — 쉬움 모드는 두 글자 한자어만, 음이 겹치는 보기는 뒤로 */
function readingChoices(answer, n, easy) {
  const pool = easy ? ALL_WORDS.filter(function (w) { return w.word.length === 2; }) : ALL_WORDS;
  const seen = {};
  seen[answer] = true;
  function sharesSyllable(read) {
    for (let i = 0; i < read.length; i++) {
      if (answer.indexOf(read.charAt(i)) >= 0) return true;
    }
    return false;
  }
  const scored = shuffle(pool).map(function (w, i) {
    let score = 0;
    if (easy && sharesSyllable(w.read)) score -= 2;
    return { v: w.read, score: score, rand: i };
  });
  const out = [];
  byScore(scored).forEach(function (o) {
    if (out.length >= n || seen[o.v]) return;
    seen[o.v] = true;
    out.push(o.v);
  });
  return out;
}

/* 문장 보기 — [ ] 안의 말과 같은 뜻을 가진 글자가 보기에 끼지 않게 거른다 */
function sentenceChoices(h, sent, n) {
  const word = sent.word;
  const except = sent.except || [];
  return hanjaChoices(h, n, function (x) {
    if (except.indexOf(x.ch) >= 0) return false;
    if (x.hun.indexOf(word) >= 0) return false;
    if (word.indexOf(hunParts(x.hun).hun) >= 0) return false;
    const s = EASY_SENT[x.ch];
    if (s && s.word === word) return false;
    return true;
  });
}

function makeQuestion(type, h, easy) {
  const base = {
    kind: type,
    ch: h.ch,
    hun: h.hun,
    strokes: h.strokes,
    radical: h.radical,
    radicalHun: h.radicalHun,
    radicalStrokes: h.radicalStrokes,
    note: h.note || "",
    words: h.words
  };

  if (type === "sentence") {
    const sent = EASY_SENT[h.ch];
    if (!sent) return makeQuestion("hun", h, easy);
    return Object.assign(base, {
      prompt: "빈 곳에 어울리는 한자를 골라 보세요.",
      display: sent.text,
      displayKind: "sentence",
      answer: h.ch,
      options: shuffle([h.ch].concat(sentenceChoices(h, sent, 3)))
    });
  }

  if (type === "hun") {
    const answer = h.hun;
    return Object.assign(base, {
      prompt: easy ? "이 한자는 무슨 뜻·소리일까요?" : "다음 한자의 훈과 음으로 알맞은 것은?",
      display: h.ch,
      displayKind: "hanja",
      answer: answer,
      options: shuffle([answer].concat(hunChoices(h, 3)))
    });
  }

  if (type === "hanja") {
    const answer = h.ch;
    return Object.assign(base, {
      prompt: easy ? "'" + h.hun.split(" / ")[0] + "' 한자는 어느 것일까요?" : "다음 훈과 음에 해당하는 한자는?",
      display: h.hun,
      displayKind: "hun",
      answer: answer,
      options: shuffle([answer].concat(hanjaChoices(h, 3)))
    });
  }

  // 읽기 문제는 쉬움 모드에서 두 글자 한자어만 쓴다 (예: 土山 → 토산)
  const wordPool = easy ? h.words.filter(function (w) { return w[0].length === 2; }) : h.words;
  const wordList = wordPool.length ? wordPool : h.words;
  const wordEntry = wordList[Math.floor(Math.random() * wordList.length)];

  if (type === "read") {
    const answer = wordEntry[1];
    return Object.assign(base, {
      prompt: easy ? "이 한자어는 어떻게 읽을까요?" : "다음 단어의 독음으로 알맞은 것은?",
      display: wordEntry[0],
      displayKind: "word",
      wordEntry: wordEntry,
      answer: answer,
      options: shuffle([answer].concat(readingChoices(answer, 3, easy)))
    });
  }

  // blank — 시험 연습(hard) 모드에서만 나온다
  const answer = h.ch;
  const blanked = wordEntry[0].split("").map(function (c) { return c === h.ch ? "□" : c; }).join("");
  return Object.assign(base, {
    prompt: "□에 들어갈 한자는?",
    display: blanked,
    displayKind: "blank",
    wordEntry: wordEntry,
    answer: answer,
    options: shuffle([answer].concat(hanjaChoices(h, 3)))
  });
}

function buildQuiz(opts) {
  const o = opts || {};
  const easy = o.mode !== "hard";
  const pool = (o.pool && o.pool.length ? o.pool : HANJA).slice();
  let count = Math.max(1, Math.min(o.count || 10, 100));

  let picked;
  if (count >= pool.length) {
    picked = shuffle(pool);
  } else {
    picked = shuffle(pool).slice(0, count);
  }
  if (count > picked.length) {
    const extra = shuffle(pool);
    let i = 0;
    while (picked.length < count) { picked.push(extra[i % extra.length]); i++; }
  }

  const cycle = easy ? TYPE_CYCLE.easy : TYPE_CYCLE.hard;
  const offset = Math.floor(Math.random() * cycle.length);
  return picked.map(function (h, i) {
    const type = cycle[(i + offset) % cycle.length];
    return makeQuestion(type, h, easy);
  });
}

if (typeof window !== "undefined") {
  window.HANJA = HANJA;
  window.CATEGORIES = CATEGORIES;
  window.EASY_SENT = EASY_SENT;
  window.buildQuiz = buildQuiz;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { HANJA: HANJA, CATEGORIES: CATEGORIES, EASY_SENT: EASY_SENT, buildQuiz: buildQuiz };
}
