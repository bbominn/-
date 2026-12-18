/**
 * AI CAFE – 레시피 대모험
 * 16x16 / 24x24 픽셀 아트 스프라이트 렌더링 엔진
 * 모든 지형, 장애물, 바리스타 캐릭터, 15종 음료 재료, 카페 건물, UI 아이콘을 픽셀 매트릭스로 생성
 */
(function (global) {
  'use strict';

  const AICafe = (global.AICafe = global.AICafe || {});

  const PALETTE = {
    '.': null,
    // 외곽선 / 그림자
    'k': '#1F1814', // 깊은 픽셀 외곽선
    's': 'rgba(26, 20, 14, 0.28)', // 바닥 그림자
    'w': '#FFFFFF', // 순백 하이라이트
    'W': '#F5F2EB', // 크림 화이트
    'g': '#D4DCE3', // 연회색
    'G': '#8E99A4', // 중간 회색
    'D': '#4B535C', // 짙은 회색

    // 모래 지형 (참고 이미지 톤)
    'y': '#F3E17A', // 밝은 모래
    'Y': '#E8D166', // 기본 모래
    'z': '#D9BE52', // 어두운 모래
    'Z': '#C3A640', // 모래 점/균열

    // 갈색 돌길
    'b': '#927B64', // 밝은 돌
    'B': '#7B6550', // 기본 돌
    'm': '#65513F', // 어두운 돌
    'M': '#4A3A2B', // 줄눈(모르타르)

    // 초록 자연 (나무/풀/청포도)
    'l': '#97DE58', // 아주 밝은 연두
    'L': '#69C245', // 밝은 초록
    'e': '#429B3B', // 중간 초록
    'E': '#2A6D31', // 어두운 초록
    'f': '#194725', // 깊은 숲 그림자

    // 파랑/하늘 (연못/우유/탄산수/얼음)
    'c': '#D6F6FF', // 아주 연한 하늘
    'C': '#8CE0FF', // 밝은 하늘
    'a': '#45B2E3', // 맑은 파랑
    'A': '#227BB0', // 연못 파랑
    'u': '#175482', // 깊은 파랑

    // 빨강/분홍 (딸기/카페 어닝/캔디)
    'p': '#FFD1E0', // 연분홍
    'P': '#FF7BA3', // 핑크
    'r': '#FF4769', // 밝은 빨강
    'R': '#D92646', // 진한 빨강
    'q': '#961731', // 검붉은 그림자

    // 주황/노랑 (패션후르츠/망고/왕꿈틀이)
    'o': '#FFE078', // 밝은 노랑
    'O': '#FFB732', // 황금 주황
    't': '#F2791D', // 진한 주황
    'T': '#BD4C12', // 어두운 주황

    // 갈색/초코/나무/피부
    'h': '#FFDFC4', // 밝은 피부
    'H': '#F2BF99', // 피부 그림자
    'n': '#C79663', // 연갈색 (웨이퍼/나무)
    'N': '#9C683B', // 중간 갈색 (머리카락/바위)
    'x': '#6E4022', // 초코 브라운
    'X': '#452312', // 다크 초코

    // 보라/워프 포털
    'v': '#C878FF', // 밝은 보라
    'V': '#7A32CC', // 진한 보라
    'd': '#361366', // 깊은 구멍 보라
  };

  function createCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  function drawMatrix(matrix, customPalette) {
    const h = matrix.length;
    const w = matrix[0].length;
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    const pal = customPalette ? Object.assign({}, PALETTE, customPalette) : PALETTE;

    for (let y = 0; y < h; y++) {
      const row = matrix[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const color = pal[ch];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    return canvas;
  }

  function scaleCanvas(src, scale) {
    const dst = createCanvas(src.width * scale, src.height * scale);
    const ctx = dst.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, dst.width, dst.height);
    return dst;
  }

  // =========================================================================
  // 1. 지형 타일 (16x16)
  // =========================================================================
  const TERRAIN_MATRICES = {
    sand_0: [
      'YYYYYYYYYYYYYYYY',
      'YYyYYYYYYYYYYYYY',
      'YYYYYYYYYYYYyYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYzYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYyYYYYYYYYYYYYY',
      'YYYYYYYYYYYYzYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYyYYYYYYY',
      'YYYYzYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYyYYY',
      'YYYYYYYYYYYYYYYY',
    ],
    sand_1: [
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYyYYYYYYY',
      'YYYzYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYzYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYyYYYYYYYYYYY',
      'YYYYYYYYYYZYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYzYYYYYYYYYYYYY',
      'YYYYYYYYYYYYyYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYeYYYYYYYY',
      'YYYYYYeLeYYYYYYY',
      'YYYYYYYZYzYYYYYY',
      'YYYYYYYYYYYYYYYY',
    ],
    sand_2: [
      'YYYYYYYYYYYYYYYY',
      'YYYYyYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYzZYYYY',
      'YYYYYYYYYYYzYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYyYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYyYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYZZYYYYYYYYYYY',
      'YYYYzYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYyYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
    ],
    sand_3: [
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYyYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYeYYYYYYYYYYYY',
      'YYeLeYYYYYYYYYYY',
      'YYYZYzYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYYzYYY',
      'YYYYYYYYYYyYYYYY',
      'YYYYYYYYYYYYYYYY',
      'YYYYYYYYYYYoYYYY',
      'YYYYYYYYYYeLeYYY',
      'YYYYYYYYYYYZYzYY',
      'YYYYYYYYYYYYYYYY',
    ],
    path_0: [
      'MMMMMMMMMMMMMMMM',
      'MbbbBMbbbbBMbbbM',
      'MbBBBMbBBBMbBBBM',
      'MbBBmMbBBmMbBBmM',
      'MMMMMMmMMMMMMMMM',
      'MbbbbBMbbbbBMbbM',
      'MbBBBMbBBBMbBBmM',
      'MbBBmMbBBmMbBBmM',
      'MMMMMMMMMMMMMMMM',
      'MbbBMbbbbBMbbbbM',
      'MbBMbBBBMbBBBBBM',
      'MbMmMbBBmMbBBBmM',
      'MMMMMMMMMMMMMMMM',
      'MbbbbBMbbbBMbbbM',
      'MbBBBMbBBBMbBBmM',
      'MmmmmMMmmmMMmmmM',
    ],
    path_1: [
      'MMMMMMMMMMMMMMMM',
      'MbbbBMbbbbBMbbbM',
      'MbBBBMbBBBMbBBBM',
      'MbBBmMbBBmMbBBmM',
      'MMMMMMMMMMMMMMMM',
      'MbbbbBMbbbBMbbbM',
      'MbBBBMbBBbMbBBmM',
      'MbBBmMbBBmMbBBmM',
      'MMMMMMMMMMMMMMMM',
      'MbbbBMbbbbBMbbbM',
      'MbBBMbBBBBMbBBBM',
      'MbBmMbBBBmMbBBmM',
      'MMMMMMMMMMMMMMMM',
      'MbbbBMbbbbBMbbbM',
      'MbBBMbBBBMbBBBmM',
      'MmmmMMmmmmMMmmmM',
    ],
    water_0: [
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAaaAAAAAAAAAAAA',
      'AAAaaaAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAaAAA',
      'AAAAAAAAAAaaCaaA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAaAAAAAAAAAAA',
      'AAaaCaaAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAaaAAAA',
      'AAAAAAAAAAAaaaAA',
      'AAAAAAAAAAAAAAAA',
    ],
    water_1: [
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAaaAAAAAAAAAAA',
      'AAAAaaaAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAaAAAA',
      'AAAAAAAAAaaCaaAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAaaAAAAAAAAA',
      'AAAaaCaaAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAAAAAAAA',
      'AAAAAAAAAaaAAAAA',
      'AAAAAAAAAAaaaAAA',
      'AAAAAAAAAAAAAAAA',
    ],
    grass_edge: [
      'eLeLeLeLeLeLeLeL',
      'LeLeLeLeLeLeLeLe',
      'eLeLLeLeLeLeLLeL',
      'LeLeLeLeLeLeLeLe',
      'eLeLeLeLeLeLeLeL',
      'LLeLeLeLLeLeLeLe',
      'eLeLeLeLeLeLeLeL',
      'LeLeLeLeLeLeLLeL',
      'eLeLeLLeLeLeLeLe',
      'LeLeLeLeLeLeLeLe',
      'eLeLeLeLeLeLeLeL',
      'LeLLeLeLeLeLLeLe',
      'eLeLeLeLeLeLeLeL',
      'EEEEEEEEEEEEEEEE',
      'fEfEfEfEfEfEfEfE',
      'ZZZZZZZZZZZZZZZZ',
    ],
    cliff_top: [
      'nnnnnnnnnnnnnnnn',
      'nNNNNNNNNNNNNNNn',
      'nNNnNNNNNNNNNNNn',
      'nNNNNNNNNnNNNNNn',
      'nNNNNNNNNNNNNNNn',
      'nNNNNnNNNNNNNNNn',
      'nNNNNNNNNNNnNNNn',
      'nNNNNNNNNNNNNNNn',
      'nNNnNNNNNNNNNNNn',
      'nNNNNNNNNNNNNNNn',
      'NNNNNNNNNNNNNNNN',
      'xxxxxxxxxxxxxxxx',
      'xXxXxXxXxXxXxXxX',
      'XxxxXxxxXxxxXxxx',
      'XXXXXXXXXXXXXXXX',
      'ssssssssssssssss',
    ],
  };

  // =========================================================================
  // 2. 자연 장애물 스프라이트 (16x16)
  // =========================================================================
  const PROP_MATRICES = {
    tree_big: [
      '.....kkkkkk.....',
      '...kkllLLllkk...',
      '..kllLLLLLLeek..',
      '.klLLLlLLLLeeek.',
      '.kLLLLLLLLeeeEk.',
      'kLLlLLLLLeeeEEEk',
      'kLLLLLLeeeeEEfEk',
      'kLLLLeeeeeEEfffk',
      'kLLeeeeeeEEffffk',
      'kEeeeeeEEEffffEk',
      '.kEEeEEEEfffffk.',
      '.kkEEEEEEffffkk.',
      '..skkEEEEEfkks..',
      '..sskkxNNxkkss..',
      '...sskkxxkkss...',
      '....ssssssss....',
    ],
    tree_pine: [
      '.......kk.......',
      '......klLk......',
      '.....klLLek.....',
      '....klLLeeEk....',
      '.....kEEfEk.....',
      '....klLLeeEk....',
      '...klLLeeeEEk...',
      '..klLLeeeEEffk..',
      '....kEEEfffk....',
      '...klLLeeEEfk...',
      '..klLLeeEEfffk..',
      '.kLLeeeEEfffffk.',
      '.kkEEEEfffffffkk',
      '...sskkNNkkss...',
      '...sskkxxkkss...',
      '....ssssssss....',
    ],
    cactus: [
      '......kkkk......',
      '.....kRppRk.....',
      '.....kLLeEk.....',
      '..kkkklLeEk.....',
      '.kLLeklLeEk.kkk.',
      '.kLeEklLeEkkLek.',
      '.kLeEklLeEkkLek.',
      '.kLeEklLeEkkeEk.',
      '..kkEklLeEkeEk..',
      '....kklLeEkk....',
      '.....klLeEk.....',
      '.....kLLeEk.....',
      '.....kLeEEk.....',
      '....skLeEEks....',
      '...ssskkkksss...',
      '....ssssssss....',
    ],
    rock_brown: [
      '................',
      '................',
      '.....kkkkkk.....',
      '...kknnnnnnkk...',
      '..knnNNnNNNNnk..',
      '.knNNNNNNNNxxNk.',
      '.kNNNNNNNNxxxNk.',
      'kNNnNNNNNxxxxxNk',
      'kNNNNNNNxxxxxxxk',
      'kNNNNNxxxxxxxxXk',
      'kNNNNxxxxxxxXXXk',
      '.kNNxxxxxxxXXXk.',
      '.skxxxxxxxxXXks.',
      '..sskkkkkkkkss..',
      '...ssssssssss...',
      '................',
    ],
    rock_gray: [
      '................',
      '................',
      '......kkkkk.....',
      '....kkgggggkk...',
      '...kggwggggGGk..',
      '..kggggGGGGGGk..',
      '.kgggGGGGGGDDGk.',
      '.kggGGGGGGDDDDk.',
      'kggGGGGGGDDDDDDk',
      'kgGGGGGGDDDDDDDk',
      'kGGGGGDDDDDDDDDk',
      '.kGGGDDDDDDDDDk.',
      '.skGDDDDDDDDDks.',
      '..sskkkkkkkkss..',
      '...ssssssssss...',
      '................',
    ],
    stump: [
      '................',
      '................',
      '................',
      '................',
      '....kkkkkkkk....',
      '...knhhhhhhnk...',
      '..knhnnnhnnnhk..',
      '..knhnnhnhnnhk..',
      '..kknhhhhhhnkk..',
      '..kNNkkkkkkNNk..',
      '..kNNxNNNxNNxk..',
      '.kNNxxNNxxNNxxk.',
      '.kNxXxxNxxxXXxk.',
      '.skkkxxkkxxxkks.',
      '..ssssssssssss..',
      '................',
    ],
    bush_flower: [
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '...kklLLLLlkk...',
      '..klLLoLLeLLek..',
      '.kLLrLLeLLeeEEk.',
      '.kLLLeLLeoeeEEk.',
      'kLLeeeLLeeeEEffk',
      'kLeeeeeLreEEfffk',
      'kEeeeeeeEEEffffk',
      '.kEEEEEEEfffffk.',
      '.skkEEEEEEffkks.',
      '..ssskkkkkksss..',
      '....ssssssss....',
      '................',
    ],
    mushroom: [
      '................',
      '................',
      '.....kkkkkk.....',
      '...kkRRRRRRkk...',
      '..kRRwwRRrrRRk..',
      '.kRRwwwRRrrrRRk.',
      '.kRRwwRRRRwwRRk.',
      'kRRRRRRRRwwwwRRk',
      'kRqqRRRRRRwwqqRk',
      '.kkkkkkkkkkkkkk.',
      '....kWWWWWgk....',
      '....kWWWWWgk....',
      '....kWWWWggk....',
      '...sskWWWWkss...',
      '....sskkkkss....',
      '................',
    ],
    pillar: [
      '...kkkkkkkkkk...',
      '..kggggwwggggk..',
      '..kGGGGGGGGGGk..',
      '...kkkkkkkkkk...',
      '....kggGGDDk....',
      '....kggGGDDk....',
      '....kgGGDDDk....',
      '....kggGGDDk....',
      '....kegGGDDk....',
      '....keLGGDDk....',
      '....kgGeDDDk....',
      '...kggGGGGDDk...',
      '..kgggGGGGDDDk..',
      '..skkkkkkkkkks..',
      '...ssssssssss...',
      '................',
    ],
    barricade: [
      '................',
      '...kkkkkkkkkk...',
      '..kNnnnnnnnnNk..',
      '.kNxxnnnnnnxxNk.',
      '.kNkkkkkkkkkkNk.',
      '.kNnNNNNNNNNnNk.',
      '.kNnNxxNNxxNnNk.',
      '.kNkkkkkkkkkkNk.',
      '.kNnNNNNNNNNnNk.',
      '.kNnNNxxxxNNnNk.',
      '.kNxxNNNNNNxxNk.',
      '.kNkkkkkkkkkkNk.',
      '..kxxxxxxxxxxk..',
      '..skkkkkkkkkks..',
      '...ssssssssss...',
      '................',
    ],
    puddle: [
      '................',
      '................',
      '.....kkkkkk.....',
      '...kkxxxxxxkk...',
      '..kxxXXXXXXxxk..',
      '.kxXXxNNNNxXXxk.',
      '.kxXXNxxxxNXXxk.',
      'kxXXxXXooXXxXXxk',
      'kxXXXXxxxxXXXXxk',
      '.kxXXXNxxNXXXxk.',
      '.kxxXXXXXXXXxxk.',
      '..kkxxXXXXxxkk..',
      '....kkxxxxkk....',
      '......kkkk......',
      '................',
      '................',
    ],
    slime_0: [
      '................',
      '.....kkkkkk.....',
      '...kkxxxxxxkk...',
      '..kxxnnnnnnxxk..',
      '.kxxnwwnnnnxxxk.',
      '.kxxnwxxxxnxxxk.',
      'kxxxnxxxxxxnxxxk',
      'kxxkwwxxxxwwkxxk',
      'kxxkwkxxxxkwkxxk',
      'kxxxxxrRRrxxxxxk',
      'kxxxXXXXXXXXxxxk',
      'kxxXXXXXXXXXXxxk',
      '.kXXXXXXXXXXXXk.',
      '.skkkkkkkkkkkks.',
      '..ssssssssssss..',
      '................',
    ],
    slime_1: [
      '................',
      '................',
      '................',
      '....kkkkkkkk....',
      '..kkxxxxxxxxkk..',
      '.kxxnnnnnnnnxxk.',
      'kxxnwwnnnnnnxxxk',
      'kxxnwxxxxxxxxxxk',
      'kxxkwwxxxxwwkxxk',
      'kxxkwkxxxxkwkxxk',
      'kxxxxxrRRrxxxxxk',
      'kxxXXXXXXXXXXxxk',
      'kXXXXXXXXXXXXXXk',
      'skkkkkkkkkkkkkks',
      '.ssssssssssssss.',
      '................',
    ],
    // 부스터 1: 에스프레소 스피드샷 (속도 UP)
    boost_speed: [
      '........kk......',
      '.......koOk.....',
      '......koOOk.....',
      '.....koOOkkk....',
      '....kOOOOOOk....',
      '...kOOwwwwOOk...',
      '...kkkOwwOkk....',
      '.....kOwwOk.....',
      '....kOwwwwOk....',
      '...kOOwOOwOOk...',
      '...kOOOOOOOOkk..',
      '....kOttttOkOk..',
      '....kttttttkk...',
      '.....kkkkkk.....',
      '....ssssssss....',
      '................',
    ],
    // 부스터 2: +5초 보너스 시계
    boost_time: [
      '......kkkk......',
      '.....kOOOOk.....',
      '....kkOOOOkk....',
      '...kLLwwwwLLk...',
      '..kLLwwkkwwLLk..',
      '..kLwwwkkwwwLk..',
      '.kLLwwwkkwwwLLk.',
      '.kLLwwwkkkkwLLk.',
      '.kLLwwwwwwwwLLk.',
      '..kLwwwwwwwwLk..',
      '..kLLeewwweLLk..',
      '...kLLeeeeLLk...',
      '....kkEEEEkk....',
      '......kkkk......',
      '....ssssssss....',
      '................',
    ],
    // 부스터 3: 반짝 방어막 배지
    boost_shield: [
      '.......kk.......',
      '.....kkCCkk.....',
      '...kkCCwwCCkk...',
      '..kCCwwCCwwCCk..',
      '..kCwaawwaaWCk..',
      '..kCwawwwwawCk..',
      '..kCwawwwwawCk..',
      '..kCwaawwaaWCk..',
      '...kCaawwaaCk...',
      '...kCaaaaaaCk...',
      '....kAaaaaAk....',
      '.....kAaaAk.....',
      '......kAAk......',
      '.......kk.......',
      '.....ssssss.....',
      '................',
    ],
    // 순간이동 구멍 (워프 홀 2프레임 소용돌이 애니메이션)
    portal_0: [
      '................',
      '....kkkkkkkk....',
      '..kkNNnnnnNNkk..',
      '.kNNkkkkkkkkNNk.',
      '.kNkddVVVVddkNk.',
      'kNkddVvvvvVddkNk',
      'kNkdVvCCwwvVdkNk',
      'kNkdVvCwwCvVdkNk',
      'kNkdVvwwCCvVdkNk',
      'kNkddVvvvvVddkNk',
      '.kNkddVVVVddkNk.',
      '.kNNkkkkkkkkNNk.',
      '..kkxxNNNNxxkk..',
      '....kkkkkkkk....',
      '....ssssssss....',
      '................',
    ],
    portal_1: [
      '................',
      '....kkkkkkkk....',
      '..kkNNnnnnNNkk..',
      '.kNNkkkkkkkkNNk.',
      '.kNkddvVVvddkNk.',
      'kNkdVVvCCvVVdkNk',
      'kNkdVvCwwCvVdkNk',
      'kNkdVvwCCwvVdkNk',
      'kNkdVvCwwCvVdkNk',
      'kNkdVVvCCvVVdkNk',
      '.kNkddvVVvddkNk.',
      '.kNNkkkkkkkkNNk.',
      '..kkxxNNNNxxkk..',
      '....kkkkkkkk....',
      '....ssssssss....',
      '................',
    ],
  };

  // =========================================================================
  // 3. 작은 카페 출구 건물 (24x24 픽셀 아트)
  // =========================================================================
  const CAFE_OPEN_MATRIX = [
    '........kkkkkkkk........',
    '.......kWWWWWWWWk.......',
    '......kWxxWxxWxxWk......',
    '......kWWWWWWWWWWk......',
    '....kkkkkkkkkkkkkkkk....',
    '...kxxxxxxxxxxxxxxxXk...',
    '..kxNNNNNNNNNNNNNNNNxk..',
    '.kxNNNNNNNNNNNNNNNNNNxk.',
    '.kkkkkkkkkkkkkkkkkkkkkk.',
    'kRRWWWRRWWWRRWWWRRWWWRRk',
    'kRRWWWRRWWWRRWWWRRWWWRRk',
    'kqqgggqqgggqqgggqqgggqqk',
    '.kkkkkkkkkkkkkkkkkkkkkk.',
    '.kWWWWWWWWWWWWWWWWWWWWk.',
    '.kWkkkkkkWWkkWWkkkkkkWk.',
    '.kWkCooCkWWxxWWkCooCkWk.',
    '.kWkoooCkWxxxxWkoooCkWk.',
    '.kWkoooCkWxxOxWkoooCkWk.',
    '.kWkkkkkkWxxxxWkkkkkkWk.',
    '.kWWWWWWWWxxxxWWWWWWWWk.',
    '.kbbbbbbbWxxxxWbbbbbbbk.',
    '.kkkkkkkkkxxxxkkkkkkkkk.',
    '.ssmmmmmmmbbbbmmmmmmmss.',
    '..ssssssssssssssssssss..',
  ];

  const CAFE_LOCKED_MATRIX = [
    '........kkkkkkkk........',
    '.......kggggggggk.......',
    '......kgxxgxxgxxgk......',
    '......kggggggggggk......',
    '....kkkkkkkkkkkkkkkk....',
    '...kxxxxxxxxxxxxxxxXk...',
    '..kxNNNNNNNNNNNNNNNNxk..',
    '.kxNNNNNNNNNNNNNNNNNNxk.',
    '.kkkkkkkkkkkkkkkkkkkkkk.',
    'kqqgggqqgggqqgggqqgggqqk',
    'kqqgggqqgggqqgggqqgggqqk',
    'kDDGGGDDGGGDDGGGDDGGGDDk',
    '.kkkkkkkkkkkkkkkkkkkkkk.',
    '.kWWWWWWWWWWWWWWWWWWWWk.',
    '.kWkkkkkkWWkkWWkkkkkkWk.',
    '.kWkDDDDkWWxxWWkDDDDkWk.',
    '.kWkDGDDkWxxxxWkDGDDkWk.',
    '.kWkDDDDkWxxGxWkDDDDkWk.',
    '.kWkkkkkkWxxxxWkkkkkkWk.',
    '.kWWWWWWWWxxxxWWWWWWWWk.',
    '.kbbbbbbbWxxxxWbbbbbbbk.',
    '.kkkkkkkkkxxxxkkkkkkkkk.',
    '.ssmmmmmmmbbbbmmmmmmmss.',
    '..ssssssssssssssssssss..',
  ];

  // =========================================================================
  // 4. 바리스타 플레이어 캐릭터 (16x16, 4방향 × 3프레임)
  // 앞치마(초록/에메랄드 카페 앞치마) + 흰 셔츠 + 바리스타 모자
  // =========================================================================
  const PLAYER_MATRICES = {
    down: [
      // idle / center
      [
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEELLOOLLeEk..',
        '..keeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..kNhhhhhhhhNk..',
        '..kNhkhhhhkhNk..',
        '..kNhpHHHHphNk..',
        '...kkhhhhhhkk...',
        '..kWWkEEEEkWWk..',
        '..kWWkELLekWWk..',
        '..khWkEEEEkWhk..',
        '...kkkEEEEkkk...',
        '....kxxkkxxk....',
        '....kXXkkXXk....',
        '....skksskks....',
      ],
      // walk 1
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEELLOOLLeEk..',
        '..keeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..kNhhhhhhhhNk..',
        '..kNhkhhhhkhNk..',
        '..kNhpHHHHphNk..',
        '...kkhhhhhhkk...',
        '.khWWkEEEEkWWk..',
        '..kWWkELLekWWhk.',
        '...kkkEEEEkkk...',
        '...kxxk..kxxk...',
        '...kXXk...kk....',
        '...skkssssss....',
      ],
      // walk 2
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEELLOOLLeEk..',
        '..keeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..kNhhhhhhhhNk..',
        '..kNhkhhhhkhNk..',
        '..kNhpHHHHphNk..',
        '...kkhhhhhhkk...',
        '..kWWkEEEEkWWhk.',
        '.khWWkELLekWWk..',
        '...kkkEEEEkkk...',
        '...kxxk..kxxk...',
        '....kk...kXXk...',
        '....sssssskks...',
      ],
    ],
    up: [
      // idle
      [
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEEeeeeeeEEk..',
        '..keeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..kNNNNNNNNNNk..',
        '..kNNNNNNNNNNk..',
        '..kNNxNNNNxNNk..',
        '...kkNNNNNNkk...',
        '..kWWkWWWWkWWk..',
        '..kWWkEEEEkWWk..',
        '..khWkWWWWkWhk..',
        '...kkkEEEEkkk...',
        '....kxxkkxxk....',
        '....kXXkkXXk....',
        '....skksskks....',
      ],
      // walk 1
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEEeeeeeeEEk..',
        '..keeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..kNNNNNNNNNNk..',
        '..kNNNNNNNNNNk..',
        '..kNNxNNNNxNNk..',
        '...kkNNNNNNkk...',
        '.khWWkWWWWkWWk..',
        '..kWWkEEEEkWWhk.',
        '...kkkEEEEkkk...',
        '...kxxk..kxxk...',
        '...kXXk...kk....',
        '...skkssssss....',
      ],
      // walk 2
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEEeeeeeeEEk..',
        '..keeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..kNNNNNNNNNNk..',
        '..kNNNNNNNNNNk..',
        '..kNNxNNNNxNNk..',
        '...kkNNNNNNkk...',
        '..kWWkWWWWkWWhk.',
        '.khWWkEEEEkWWk..',
        '...kkkEEEEkkk...',
        '...kxxk..kxxk...',
        '....kk...kXXk...',
        '....sssssskks...',
      ],
    ],
    left: [
      // idle
      [
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kOOeeEEEEeEk..',
        '.keeeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..khhhhNNNNNNk..',
        '..khkhhNNNNNNk..',
        '..kphHHNNNNNNk..',
        '...kkhhhhNNkk...',
        '....kEEWWWWWk...',
        '...kEEELWWWhk...',
        '....kEEWWWWWk...',
        '....kEEEkkkk....',
        '....kxxkxxk.....',
        '....kXXkXXk.....',
        '....skkskks.....',
      ],
      // walk 1
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kOOeeEEEEeEk..',
        '.keeeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..khhhhNNNNNNk..',
        '..khkhhNNNNNNk..',
        '..kphHHNNNNNNk..',
        '...kkhhhhNNkk...',
        '...kEEEWWWWk....',
        '..khEEELWWWhk...',
        '....kEEEkkkk....',
        '...kxxk..kxxk...',
        '...kXXk..kXXk...',
        '...skksssskks...',
      ],
      // walk 2
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kOOeeEEEEeEk..',
        '.keeeeeeeeeeEk..',
        '..kkNNNNNNNNkk..',
        '..khhhhNNNNNNk..',
        '..khkhhNNNNNNk..',
        '..kphHHNNNNNNk..',
        '...kkhhhhNNkk...',
        '....kEEWWWWWk...',
        '....kEELWWWhk...',
        '....kEEEkkkk....',
        '.....kxxxxk.....',
        '.....kXXXXk.....',
        '.....skkkks.....',
      ],
    ],
    right: [
      // idle
      [
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEeEEEEeeOOk..',
        '..kEeeeeeeeeeek.',
        '..kkNNNNNNNNkk..',
        '..kNNNNNNhhhhk..',
        '..kNNNNNNhhkhk..',
        '..kNNNNNNHHhpk..',
        '...kkNNhhhhkk...',
        '...kWWWWWEEk....',
        '...khWWLEEEk....',
        '...kWWWWWEEk....',
        '....kkkkEEEk....',
        '.....kxxkxxk....',
        '.....kXXkXXk....',
        '.....skkskks....',
      ],
      // walk 1
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEeEEEEeeOOk..',
        '..kEeeeeeeeeeek.',
        '..kkNNNNNNNNkk..',
        '..kNNNNNNhhhhk..',
        '..kNNNNNNhhkhk..',
        '..kNNNNNNHHhpk..',
        '...kkNNhhhhkk...',
        '....kWWWWEEEk...',
        '...khWWLEEEhk...',
        '....kkkkEEEk....',
        '...kxxk..kxxk...',
        '...kXXk..kXXk...',
        '...skksssskks...',
      ],
      // walk 2
      [
        '................',
        '....kkkkkkkk....',
        '...kEEEEEEEEk...',
        '..kEeEEEEeeOOk..',
        '..kEeeeeeeeeeek.',
        '..kkNNNNNNNNkk..',
        '..kNNNNNNhhhhk..',
        '..kNNNNNNhhkhk..',
        '..kNNNNNNHHhpk..',
        '...kkNNhhhhkk...',
        '...kWWWWWEEk....',
        '...khWWLEEk.....',
        '....kkkkEEEk....',
        '.....kxxxxk.....',
        '.....kXXXXk.....',
        '.....skkkks.....',
      ],
    ],
  };

  // =========================================================================
  // 5. 음료 재료 15종 픽셀 아트 스프라이트 (16x16)
  // 실제 생김새와 특징을 정확히 반영!
  // =========================================================================
  const INGREDIENT_MATRICES = {
    // 1. 우유 (파란/하얀 우유팩)
    milk: [
      '.....kkkkkk.....',
      '....kaaaaaak....',
      '...kWWwwwwWWk...',
      '..kWWaaaaaaWWk..',
      '..kkkkkkkkkkkk..',
      '..kwwWWWWWWggk..',
      '..kwwWWaaWWggk..',
      '..kwwWaaaaWggk..',
      '..kwwWaaCaWggk..',
      '..kwwWWaaWWggk..',
      '..kwwWWWWWWggk..',
      '..kwwaaaaaaagk..',
      '..kwwWWWWWWggk..',
      '..kggggggggggk..',
      '...kkkkkkkkkk...',
      '....ssssssss....',
    ],

    // 2. 탄산수 (시원한 하늘색 탄산수 병 + 기포)
    sparkling_water: [
      '......kkkk......',
      '.....kggggk.....',
      '.....kAAAAk.....',
      '.....kCwwAk.....',
      '....kCCwwAAk....',
      '...kCCwwwwAAk...',
      '...kCwCCwCAAk...',
      '...kCCwwCCAAk...',
      '...kCwCCwCAAk...',
      '...kCCwCCwAAk...',
      '...kCaaCCaaAk...',
      '...kCawaaawAk...',
      '...kCCaaaaAAk...',
      '...kAAAuuAAAk...',
      '....kkkkkkkk....',
      '....ssssssss....',
    ],

    // 3. 핫초코 분말 (코코아 봉지/틴 + 진한 초코 가루)
    hot_choco: [
      '....kkkkkkkk....',
      '...kOOOOOOOOk...',
      '..kxxxxxxxxxxk..',
      '..kxXXxxxxXXxk..',
      '..kxXnnWWnnXxk..',
      '..kxXnWxxWnXxk..',
      '..kxXnWxxWnXxk..',
      '..kxXnnWWnnXxk..',
      '..kxxxxxxxxxxk..',
      '..kxXXXXXXXXxk..',
      '.kkxXXxXXxXXxkk.',
      'kxxxXXXXXXXXxxxk',
      'kXxxxXXXXXXxxxXk',
      '.kXXXXXXXXXXXXk.',
      '..kkkkkkkkkkkk..',
      '...ssssssssss...',
    ],

    // 4. 패션후르츠청 (황금 주황 청 병 + 까만 씨앗)
    passionfruit: [
      '....kkkkkkkk....',
      '...kNNNNNNNNk...',
      '....kxxxxxxk....',
      '...kOOOOOOOOkk..',
      '..kOOooOOooOOOk.',
      '..kOOkOOOkOOtOk.',
      '..kOOoOOOOoktOk.',
      '..kOOkOOoOOttOk.',
      '..kOOoOOkOOttOk.',
      '..kOOOkOOoOttOk.',
      '..kOOtoOOktOttk.',
      '..kOOttooOOtttk.',
      '..kttttttttTTTk.',
      '...kkkkkkkkkkk..',
      '....sssssssss...',
      '................',
    ],

    // 5. 청포도 베이스 (에메랄드 청포도 송이 & 연두 빛깔)
    green_grape: [
      '.......kk.......',
      '......kxxk......',
      '....kkxLLxkk....',
      '...klLLkkLLek...',
      '..kklLLllLLekk..',
      '.klLwlLklLwlLek.',
      '.klLLLeklLLLeEk.',
      '.kkeeEkkkeeEEkk.',
      '..klLwlLklLwek..',
      '..klLLLeklLLek..',
      '...kkeeEkkeeEk..',
      '....klLwlLLek...',
      '....klLLLeEEk...',
      '.....kkeeEEk....',
      '......kkkkk.....',
      '.....sssssss....',
    ],

    // 6. 딸기청 (선명한 루비 레드 딸기 과육 병)
    strawberry: [
      '....kkkkkkkk....',
      '...kLLeeeeLLk...',
      '....keeeeeek....',
      '...krrrrrrrrkk..',
      '..krppRRRRrrRRk.',
      '..krpRRqRRRRRRk.',
      '..krrRRqRRpRRqk.',
      '..krRRRRRRpRRqk.',
      '..krRqRRRRRRqqk.',
      '..krrRRpRRqRqqk.',
      '..krRRRqqRRRqqk.',
      '..kRRqqRRqqRqqk.',
      '..kqqqqqqqqqqqk.',
      '...kkkkkkkkkkk..',
      '....sssssssss...',
      '................',
    ],

    // 7. 리치 팝핑펄 (진주빛 반투명 동글동글 팝핑펄)
    lychee_pearl: [
      '................',
      '......kkkk......',
      '....kkwpWWkk....',
      '...kwpWWWWppk...',
      '..kkpWWppWWpkk..',
      '.kwpWWkppkWWwpk.',
      '.kWWpWWppWWpWWk.',
      '.kkpWWpWWpWWpkk.',
      'kwpWWpWppWpWWwpk',
      'kWWpWWpWWpWWpWWk',
      'kppWWppWWppWWppk',
      '.kppppppppppppk.',
      '..kPPPPPPPPPPk..',
      '...kkkkkkkkkk...',
      '....ssssssss....',
      '................',
    ],

    // 8. 오레오 분쇄 쿠키 (까만 쿠키 조각 & 흰 크림 크럼블)
    oreo_crumble: [
      '................',
      '.....kkkkkk.....',
      '...kkDDDDDDkk...',
      '..kDDkDDDDkDDk..',
      '..kDkDDkkDDkDk..',
      '..kWWWWWWWWWWk..',
      '..kDDkkDDkkDDk..',
      '.kkDDDDDDDDDDkk.',
      'kDDkDDkWWkDDkDDk',
      'kDDDDkkWWkkDDDDk',
      'kDDkDDkWWkDDkDDk',
      '.kkDDkkDDkkDDkk.',
      '..kDDk.kk.kDDk..',
      '..kkk..kk..kkk..',
      '...ssssssssss...',
      '................',
    ],

    // 9. 초코 롤리폴리 (줄무늬 초코 웨이퍼 스틱)
    choco_rollypoly: [
      '...........kkk..',
      '..........kXnxk.',
      '.........kXnXnk.',
      '........kXnXnxk.',
      '.......kXnXnxk..',
      '......kXnXnxk...',
      '.....kXnXnxkk...',
      '....kXnXnxkXnk..',
      '...kXnXnxkXnXnk.',
      '..kXnXnxkXnXnxk.',
      '.kXnXnxkXnXnxk..',
      '.knXnxkXnXnxk...',
      '.kXnxkXnXnxk....',
      '..kkknXnxkk.....',
      '.....kkkk.......',
      '...sssssssss....',
    ],

    // 10. 동결건조 혼합과일 (딸기 빨강, 사과 연노랑, 망고 주황, 복숭아 분홍)
    freeze_dried_fruit: [
      '................',
      '....kkkk.kkkk...',
      '...krrRRkoOOOk..',
      '..krpRRRkoOOTk..',
      '..kRRRRRkoOTTk..',
      '...kkkkkkOOTk...',
      '..kkkk.kkkkkk...',
      '.kWWooWkkppPPk..',
      '.kWooooWkpPPPpk.',
      '.kWooYYWkppPPpk.',
      '..kkYYkkkkPPPkk.',
      '...krrRRkoOOOk..',
      '...kRRqqkoOTTk..',
      '....kkkk.kkkk...',
      '...ssssssssss...',
      '................',
    ],

    // 11. 코코넛 젤리 (반투명 우윳빛 네모 큐브 젤리 3조각)
    coconut_jelly: [
      '................',
      '....kkkkkkk.....',
      '...kwwwwWWgk....',
      '...kwWWWWggk....',
      '...kwWWccggk....',
      '.kkkkkkccggkkkk.',
      'kwwwwWWkkkkwwwWk',
      'kwWWWWggkkWWWggk',
      'kwWWccggkkWccggk',
      'kWWcccggkkcccggk',
      'kgggggggkkgggggk',
      '.kkkkkkggggkkkk.',
      '.....kkkkkkk....',
      '....ssssssss....',
      '................',
      '................',
    ],

    // 12. 왕꿈틀이 젤리 (알록달록 주황+연두 구불구불 지렁이 젤리)
    gummy_worm: [
      '................',
      '....kkkkk.......',
      '...koOOtTk......',
      '..koOOkOTtk.....',
      '..kOOttTTtk.....',
      '...kkttTTtk.....',
      '.....kttTTtk....',
      '....kLLllTTk....',
      '...kllLLLLek....',
      '..kllLLeeEEk....',
      '..kLLeeeEEk.kkk.',
      '..kLLeeEEkklLLek',
      '...kkeeEEklLeEEk',
      '.....kkEEeeEEkk.',
      '......kkkkkkkk..',
      '....ssssssssss..',
    ],

    // 13. 휘핑크림 (몽글몽글 3단 소용돌이 휘핑크림)
    whipped_cream: [
      '........kkk.....',
      '.......kwwWk....',
      '......kwwWgk....',
      '.....kwwwWWk....',
      '....kwwwWWggk...',
      '...kwwWWggWWgk..',
      '..kkwwwWWWWggkk.',
      '.kwwwWWggggWWggk',
      '.kwwWWWWWWWWWWgk',
      'kkwwwWWWWWWWWggk',
      'kwwwWWggggggWWgk',
      'kwwWWWWWWWWWWggk',
      '.kggggggggggggk.',
      '..kkkkkkkkkkkk..',
      '...ssssssssss...',
      '................',
    ],

    // 14. 퍼니 마우스 캔디 (귀엽고 알록달록한 입술/웃는 캔디)
    funny_mouth_candy: [
      '................',
      '................',
      '...kkkk..kkkk...',
      '..kppPPkkPPppk..',
      '.kpPrrPPPPrrPpk.',
      '.kPrrwrrrrwrrPk.',
      'kPRrrrrrrrrrrRPk',
      'kPRrrWWWWWWrrRPk',
      'kPRrWWwWWwWWrrPk',
      'kPRrrWWWWWWrrRPk',
      '.kPRrrrrrrrrRPk.',
      '.kPRRrrrrrrRRPk.',
      '..kkRRRqqRRRkk..',
      '....kkkkkkkk....',
      '....ssssssss....',
      '................',
    ],

    // 15. 얼음 (반짝이는 하늘빛 투명 얼음 조각들)
    ice: [
      '......kkkkkk....',
      '.....kwwcccck...',
      '....kwcCCCCaak..',
      '....kccCCaaaaak.',
      '..kkkkcCCaaaAAk.',
      '.kwwcckCCaaAAk..',
      'kwcCCCkCaaAAkk..',
      'kccCCaakkkkkAAk.',
      'kcCCaaaCccCaaAk.',
      'kcCaaaaCCaaaAAk.',
      'kCCaaaaCCaaAAAk.',
      '.kCaaaACCaAAAk..',
      '..kAAAkAAAuuk...',
      '...kkk.kkkkk....',
      '....ssssssss....',
      '................',
    ],
  };

  // =========================================================================
  // 6. UI 픽셀 아이콘 (16x16)
  // =========================================================================
  const UI_MATRICES = {
    clock: [
      '.....kkkkkk.....',
      '...kkOOOOOOkk...',
      '..kOOwwwwwwOOk..',
      '.kOOwwkwwwwwOOk.',
      '.kOwwwkwwwwwwOk.',
      'kOOwwwkwwwwwwOOk',
      'kOOwwwkwwwwwwOOk',
      'kOOwwwkkkkwwwOOk',
      'kOOwwwwwwwwwwOOk',
      'kOOwwwwwwwwwwOOk',
      '.kOwwwwwwwwwwOk.',
      '.kOOwwwwwwwwOOk.',
      '..kOOggggggOOk..',
      '...kkOOOOOOkk...',
      '.....kkkkkk.....',
      '................',
    ],
    sound_on: [
      '................',
      '........kk......',
      '.......kAAk..k..',
      '......kACAk...k.',
      '..kkkkACCAk.k..k',
      '.kGGGGACCAk..k.k',
      '.kGggGACCAk..k.k',
      '.kGggGACCAk..k.k',
      '.kGggGACCAk..k.k',
      '.kGGGGACCAk..k.k',
      '..kkkkACCAk.k..k',
      '......kACAk...k.',
      '.......kAAk..k..',
      '........kk......',
      '................',
      '................',
    ],
    sound_off: [
      '................',
      '........kk......',
      '.......kGGk.....',
      '......kGggk.k..k',
      '..kkkkGgggkk.kk.',
      '.kGGGGggggk..RR.',
      '.kGggGggggk.RRRR',
      '.kGggGggggk..RR.',
      '.kGggGggggk.k..k',
      '.kGGGGggggkk....',
      '..kkkkGgggk.....',
      '......kGggk.....',
      '.......kGGk.....',
      '........kk......',
      '................',
      '................',
    ],
    music_on: [
      '................',
      '......kkkkkkkkk.',
      '......kOOOoOOOk.',
      '......kOOkkkOOk.',
      '......kOOk.kOOk.',
      '......kOOk.kOOk.',
      '......kOOk.kOOk.',
      '......kOOk.kOOk.',
      '....kkkOOk.kOOk.',
      '...kOOoOOk.kOOk.',
      '...kOOOOkk.kOOk.',
      '...kOOOk.kkkOOk.',
      '....kkk.kOOoOOk.',
      '........kOOOOOk.',
      '.........kkkkk..',
      '................',
    ],
    star: [
      '.......kk.......',
      '......koOk......',
      '......kOOk......',
      '.....koOOOk.....',
      '.kkkkoOOOOokkkk.',
      'koOOOOOwwOOOOOok',
      '.kOOOOOwwOOOOOk.',
      '..kOOOOOOOOOOk..',
      '...kOOOOOOOOOk..',
      '...kOOOOOOOOOk..',
      '..kOOOOkkOOOOk..',
      '..kOOOk..kOOOk..',
      '.kOOOk....kOOOk.',
      '.kOOk......kOOk.',
      '..kk........kk..',
      '................',
    ],
    lock: [
      '................',
      '.....kkkkkk.....',
      '....kggggggk....',
      '...kggkkkkggk...',
      '...kgk....kgk...',
      '...kgk....kgk...',
      '..kkkkkkkkkkkk..',
      '..kOOOOOOOOOOk..',
      '..kOooooooooOk..',
      '..kOoooOOoooOk..',
      '..kOoooOOoooOk..',
      '..kOoooOOoooOk..',
      '..kttttttttttk..',
      '..kkkkkkkkkkkk..',
      '................',
      '................',
    ],
    trophy: [
      '................',
      '...kkkkkkkkkk...',
      '.kkOOOOOOOOOOkk.',
      'kOOkOwwOOOOOkOOk',
      'kOk.kOwwOOOk.kOk',
      'kOk.kOOOOOOk.kOk',
      '.kOk.kOOOOOk.kOk',
      '..kkk.kOOOk.kkk.',
      '.....kkOOOk.....',
      '......kOOOk.....',
      '......ktttk.....',
      '.....kOOOOOk....',
      '....kxxxxxxxk...',
      '...kXXXXXXXXXk..',
      '...kkkkkkkkkkk..',
      '................',
    ],
    gear: [
      '......kkkk......',
      '......kGGk......',
      '..kk.kGggGk.kk..',
      '.kGGkkGggGkkGGk.',
      '.kGggGGGGGGggGk.',
      '..kGGGkkkkGGGk..',
      'kkkGGk....kGGkkk',
      'kGGgGk....kGgGGk',
      'kGGgGk....kGgGGk',
      'kkkGGk....kGGkkk',
      '..kGGGkkkkGGGk..',
      '.kGggGGGGGGggGk.',
      '.kGGkkGDDGkkGGk.',
      '..kk.kGDDGk.kk..',
      '......kDDk......',
      '......kkkk......',
    ],
    arrow_down: [
      '................',
      '......kkkk......',
      '.....kOOOOk.....',
      '.....kOwwOk.....',
      '.....kOwwOk.....',
      '.....kOwwOk.....',
      '..kkkkOwwOkkkk..',
      '.kOOOOOwwOOOOOk.',
      '..kOOOOwwOOOOk..',
      '...kOOOwwOOOk...',
      '....kOOwwOOk....',
      '.....kOwwOk.....',
      '......kOOk......',
      '.......kk.......',
      '................',
      '................',
    ],
    cup_mini: [
      '.......kk.......',
      '......kRRk......',
      '.....kRkk.......',
      '...kkkkkkkkkk...',
      '..kwwwwWWWWggk..',
      '...kkkkkkkkkk...',
      '...kCwwwwCCgk...',
      '...kCPPPPPCgk...',
      '....kPPPPPCk....',
      '....kPppppCk....',
      '....kPPPPPCk....',
      '.....kPPPCk.....',
      '.....kCCCGk.....',
      '......kkkk......',
      '................',
      '................',
    ],
  };

  /**
   * 관리자가 새로 추가한 커스텀 재료를 위한 동적 픽셀 아트 스프라이트 생성
   */
  function createCustomIngredientSprite(colorHex, category) {
    const baseColor = colorHex || '#FF7BA3';
    const customPal = {
      'Q': baseColor,
    };
    let mat;
    if (category === 'base') {
      mat = [
        '......kkkk......',
        '.....kggggk.....',
        '.....kQQQQk.....',
        '....kQQwwQQk....',
        '...kQQQwwQQQk...',
        '...kQwwQQQwwk...',
        '...kQQQQQQQQk...',
        '...kQQQwwQQQk...',
        '...kQQQQQQQQk...',
        '...kQQQQQQQQk...',
        '...kQQQQQQQQk...',
        '...kQQQQQQQQk...',
        '...kQQQQQQQQk...',
        '....kkkkkkkk....',
        '....ssssssss....',
        '................',
      ];
    } else if (category === 'flavor') {
      mat = [
        '....kkkkkkkk....',
        '...kNNNNNNNNk...',
        '....kxxxxxxk....',
        '...kQQQQQQQQk...',
        '..kQQwwQQQQQQk..',
        '..kQQwQQQQQQQk..',
        '..kQQQQQQQQQQk..',
        '..kQQQwwwwQQQk..',
        '..kQQQwQQwQQQk..',
        '..kQQQwwwwQQQk..',
        '..kQQQQQQQQQQk..',
        '..kQQQQQQQQQQk..',
        '...kkkkkkkkkk...',
        '....ssssssss....',
        '................',
        '................',
      ];
    } else {
      mat = [
        '................',
        '......kkkk......',
        '....kkQQQQkk....',
        '...kQQwwwwQQk...',
        '..kQQwQQQQQQQk..',
        '..kQQQQQQQQQQk..',
        '.kQQQQQwwQQQQQk.',
        '.kQQQQQwwQQQQQk.',
        '..kQQQQQQQQQQk..',
        '..kQQQQQQQQQQk..',
        '...kQQQQQQQQk...',
        '....kkQQQQkk....',
        '......kkkk......',
        '....ssssssss....',
        '................',
        '................',
      ];
    }
    return drawMatrix(mat, customPal);
  }

  // 캐시 저장소
  const cache = {
    terrain: {},
    props: {},
    cafe: {},
    player: { down: [], up: [], left: [], right: [] },
    ingredients: {},
    ingredientsDisabled: {},
    ui: {},
    dataUrls: {},
  };

  /**
   * 비활성화(흑백/어두움) 버전 스프라이트 생성
   */
  function createDisabledSprite(srcCanvas) {
    const dst = createCanvas(srcCanvas.width, srcCanvas.height);
    const ctx = dst.getContext('2d');
    ctx.drawImage(srcCanvas, 0, 0);
    const img = ctx.getImageData(0, 0, dst.width, dst.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0) {
        const gray = Math.round(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
        d[i] = Math.round(gray * 0.65);
        d[i + 1] = Math.round(gray * 0.65);
        d[i + 2] = Math.round(gray * 0.68);
        d[i + 3] = Math.round(d[i + 3] * 0.58);
      }
    }
    ctx.putImageData(img, 0, 0);
    return dst;
  }

  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;

    // 1. 지형
    Object.keys(TERRAIN_MATRICES).forEach((k) => {
      cache.terrain[k] = drawMatrix(TERRAIN_MATRICES[k]);
    });

    // 2. 자연 장애물
    Object.keys(PROP_MATRICES).forEach((k) => {
      cache.props[k] = drawMatrix(PROP_MATRICES[k]);
    });

    // 3. 카페 건물
    cache.cafe.open = drawMatrix(CAFE_OPEN_MATRIX);
    cache.cafe.locked = drawMatrix(CAFE_LOCKED_MATRIX);

    // 4. 바리스타 캐릭터
    ['down', 'up', 'left', 'right'].forEach((dir) => {
      cache.player[dir] = PLAYER_MATRICES[dir].map((m) => drawMatrix(m));
    });

    // 5. 기본 재료 15종
    Object.keys(INGREDIENT_MATRICES).forEach((k) => {
      const sprite = drawMatrix(INGREDIENT_MATRICES[k]);
      cache.ingredients[k] = sprite;
      cache.ingredientsDisabled[k] = createDisabledSprite(sprite);
    });

    // 6. UI 아이콘
    Object.keys(UI_MATRICES).forEach((k) => {
      cache.ui[k] = drawMatrix(UI_MATRICES[k]);
    });
  }

  function getIngredientSprite(ingredient, disabled) {
    init();
    const key = ingredient.spriteKey || ingredient.id;
    if (!cache.ingredients[key]) {
      const custom = createCustomIngredientSprite(ingredient.color, ingredient.category);
      cache.ingredients[key] = custom;
      cache.ingredientsDisabled[key] = createDisabledSprite(custom);
    }
    return disabled ? cache.ingredientsDisabled[key] : cache.ingredients[key];
  }

  function getIngredientDataUrl(ingredient, scale) {
    init();
    const s = scale || 3;
    const key = `ing_${ingredient.spriteKey || ingredient.id}_${ingredient.color}_${s}`;
    if (!cache.dataUrls[key]) {
      const spr = getIngredientSprite(ingredient, false);
      cache.dataUrls[key] = scaleCanvas(spr, s).toDataURL('image/png');
    }
    return cache.dataUrls[key];
  }

  function getUiDataUrl(uiKey, scale) {
    init();
    const s = scale || 2;
    const key = `ui_${uiKey}_${s}`;
    if (!cache.dataUrls[key] && cache.ui[uiKey]) {
      cache.dataUrls[key] = scaleCanvas(cache.ui[uiKey], s).toDataURL('image/png');
    }
    return cache.dataUrls[key] || '';
  }

  function getPlayerDataUrl(dir, frame, scale) {
    init();
    const s = scale || 4;
    const key = `player_${dir}_${frame}_${s}`;
    if (!cache.dataUrls[key]) {
      const spr = cache.player[dir][frame] || cache.player.down[0];
      cache.dataUrls[key] = scaleCanvas(spr, s).toDataURL('image/png');
    }
    return cache.dataUrls[key];
  }

  function getCafeDataUrl(isOpen, scale) {
    init();
    const s = scale || 3;
    const key = `cafe_${isOpen ? 'open' : 'locked'}_${s}`;
    if (!cache.dataUrls[key]) {
      const spr = isOpen ? cache.cafe.open : cache.cafe.locked;
      cache.dataUrls[key] = scaleCanvas(spr, s).toDataURL('image/png');
    }
    return cache.dataUrls[key];
  }

  AICafe.Sprites = {
    init,
    cache,
    PALETTE,
    TERRAIN_MATRICES,
    PROP_MATRICES,
    CAFE_OPEN_MATRIX,
    CAFE_LOCKED_MATRIX,
    PLAYER_MATRICES,
    INGREDIENT_MATRICES,
    UI_MATRICES,
    getIngredientSprite,
    getIngredientDataUrl,
    getUiDataUrl,
    getPlayerDataUrl,
    getCafeDataUrl,
  };
})(window);
