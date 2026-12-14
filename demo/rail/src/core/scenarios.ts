import type { ScenarioConfig, ScenarioId, VehicleSpawn } from './types';

function buildStraightTraffic(
  startSec: number,
  endSec: number,
  sbStepSec: number,
  nbStepSec: number,
): readonly VehicleSpawn[] {
  const spawns: VehicleSpawn[] = [];
  let sbCount = 0;
  for (let t = startSec; t <= endSec; t += sbStepSec) {
    const kind = sbCount % 4 === 2 ? 'motorbike' : 'car';
    spawns.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'SB_STRAIGHT',
      kind,
      laneIndex: sbCount % 2,
    });
    sbCount += 1;
  }
  for (let t = startSec + 1.5; t <= endSec; t += nbStepSec) {
    spawns.push({
      timeSec: Number(t.toFixed(2)),
      stream: 'NB_STRAIGHT',
      kind: 'car',
    });
  }
  return spawns;
}

function mergeSpawns(
  leftSpawns: readonly VehicleSpawn[],
  straightSpawns: readonly VehicleSpawn[],
): readonly VehicleSpawn[] {
  return [...leftSpawns, ...straightSpawns].sort((a, b) => a.timeSec - b.timeSec);
}

export const SCENARIOS: readonly ScenarioConfig[] = [
  {
    id: 'peak-standard',
    name: '1. Giờ cao điểm (Tàu khách 54 km/h)',
    description:
      'Tàu khách chạy 54 km/h. Giải pháp bật 8s cuối xanh + 3s vàng rồi Đỏ sớm tại t=26s để xả sạch xe cũ qua ray, giữ 2 xe con + xe tải 12m gọn trước vạch dừng.',
    durationSec: 105,
    trainStartDistanceM: 1050,
    trainSpeedKmh: 54,
    trainLengthM: 120,
    sensorOnline: true,
    shuntingPlan: null,
    spawns: mergeSpawns(
      [
        { timeSec: 14, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 19, stream: 'NB_LEFT', kind: 'motorbike' },
        { timeSec: 42.5, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 45.5, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 48.0, stream: 'NB_LEFT', kind: 'truck' },
      ],
      buildStraightTraffic(3, 98, 3.5, 5),
    ),
  },
  {
    id: 'freight-vs-express',
    name: '2. Tàu hàng chậm vs Tàu nhanh (32 km/h)',
    description:
      'Tàu hàng dài chạy chậm 32 km/h. Bộ dự báo tính động T_ETA = D / v theo tốc độ thực tế thay vì đếm giờ cố định, có thể kéo slider tốc độ để kiểm chứng.',
    durationSec: 115,
    trainStartDistanceM: 780,
    trainSpeedKmh: 32,
    trainLengthM: 180,
    sensorOnline: true,
    shuntingPlan: null,
    spawns: mergeSpawns(
      [
        { timeSec: 25, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 33, stream: 'NB_LEFT', kind: 'motorbike' },
        { timeSec: 60.0, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 63.0, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 65.5, stream: 'NB_LEFT', kind: 'truck' },
      ],
      buildStraightTraffic(4, 108, 4, 6),
    ),
  },
  {
    id: 'shunting-van-dien',
    name: '3. Tàu dồn toa ga Văn Điển (Hủy cảnh báo an toàn)',
    description:
      'Đầu máy dồn toa tiến tới rồi dừng và lùi về ga. Dù hủy cảnh báo giữa lúc đang đếm ngược 8s xanh, đèn vẫn chạy đủ 8s xanh → 3s vàng → 5s đỏ tối thiểu rồi mới nhả xanh.',
    durationSec: 45,
    trainStartDistanceM: 360,
    trainSpeedKmh: 24,
    trainLengthM: 40,
    sensorOnline: true,
    shuntingPlan: { stopAtDistanceM: 335, reverseSpeedMps: -3 },
    spawns: mergeSpawns(
      [
        { timeSec: 3, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 12, stream: 'NB_LEFT', kind: 'truck' },
        { timeSec: 20, stream: 'NB_LEFT', kind: 'car' },
      ],
      buildStraightTraffic(2, 40, 5, 7),
    ),
  },
  {
    id: 'sensor-outage-fallback',
    name: '4. Mất cảm biến từ xa (Dự phòng chuông tại nút)',
    description:
      'Khi tầng cảm biến thượng lưu mất tín hiệu, hệ thống tự chuyển sang bắt chuông/đèn đường ngang tại nút (sớm 30s) và vẫn giữ cứng 8s cuối xanh + 3s vàng.',
    durationSec: 85,
    trainStartDistanceM: 750,
    trainSpeedKmh: 54,
    trainLengthM: 120,
    sensorOnline: false,
    shuntingPlan: null,
    spawns: mergeSpawns(
      [
        { timeSec: 12, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 18, stream: 'NB_LEFT', kind: 'motorbike' },
        { timeSec: 32, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 35, stream: 'NB_LEFT', kind: 'car' },
        { timeSec: 38, stream: 'NB_LEFT', kind: 'truck' },
      ],
      buildStraightTraffic(3, 80, 4, 6),
    ),
  },
];

export function getScenario(id: ScenarioId): ScenarioConfig {
  const found = SCENARIOS.find((scenario) => scenario.id === id);
  if (!found) {
    return SCENARIOS[0]!;
  }
  return found;
}
