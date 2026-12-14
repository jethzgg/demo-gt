import type { IntersectionSignalState, WorldState } from '../core/types';
import { formatCountdownDigits } from './canvasRenderer';

export interface PhaseNarration {
  readonly phaseIndex: 0 | 1 | 2 | 3 | 4;
  readonly badge: string;
  readonly headline: string;
  readonly subtitle: string;
  readonly tone: 'neutral' | 'warning' | 'active' | 'danger' | 'success';
}

function describeBaselinePhase(world: WorldState): PhaseNarration {
  const { nodeA } = world.signal;
  const hasBlockedA = world.vehicles.some((v) => v.blockedInBoxA);

  if (hasBlockedA && nodeA.mainLamp === 'RED') {
    return {
      phaseIndex: 3,
      badge: 'HIỆN TRẠNG • KHÓA LÒNG NÚT A',
      headline: 'Hàng chờ tràn ngược — Lòng nút A bị khóa cứng',
      subtitle:
        'Đèn cố định xả quá lâu khiến dòng xe kẹt kín lòng nút A, chặn đứng hai chiều Đường cắt A dù đèn đã xanh.',
      tone: 'danger',
    };
  }
  if (world.occupancy.queueLengthM >= 45) {
    return {
      phaseIndex: 1,
      badge: 'HIỆN TRẠNG • HÀNG CHỜ DÂNG CAO',
      headline: 'Sóng tắc từ Nút B dâng ngược dọc đoạn nối về Nút A',
      subtitle:
        'Không có camera đầu–cuối đo mật độ, Nút A vẫn mở xanh cố định và tiếp tục đẩy xe vào đoạn nối.',
      tone: 'warning',
    };
  }
  return {
    phaseIndex: 0,
    badge: 'HIỆN TRẠNG • ĐÈN CỐ ĐỊNH',
    headline: 'Chạy chu kỳ cố định — Chưa đo mật độ đoạn nối A → B',
    subtitle:
      'Dòng xe máy, xe con và xe buýt lưu thông qua Trục chính và hai nút giao theo thời gian đặt sẵn.',
    tone: 'neutral',
  };
}

function describeAllRedPhase(nodeA: IntersectionSignalState): PhaseNarration {
  const allRedDigits = formatCountdownDigits(nodeA.phaseRemainingSec);
  if (nodeA.allRedNextAxis === 'CROSS') {
    return {
      phaseIndex: 2,
      badge: 'TOÀN ĐỎ 2S • QUÉT SẠCH NÚT A',
      headline: 'Cả hai hướng cùng Đỏ 2 giây — Quét sạch lòng nút A trước khi mở Đường cắt A',
      subtitle: `Còn ${allRedDigits}s toàn đỏ (02 → 01) đồng bộ cùng đèn đỏ Đường cắt A trước khi Đường cắt A bật xanh an toàn.`,
      tone: 'warning',
    };
  }
  return {
    phaseIndex: 4,
    badge: 'GIẢI TỎA & PHỤC HỒI',
    headline: 'Toàn đỏ 2 giây quét sạch lòng nút A — Chuẩn bị trả xanh cho Trục chính',
    subtitle: `Còn ${allRedDigits}s toàn đỏ (02 → 01) đồng bộ cùng đèn đỏ Trục chính trước khi Trục chính mở xanh lại an toàn.`,
    tone: 'active',
  };
}

function describeMainCountdownOrYellow(nodeA: IntersectionSignalState): PhaseNarration {
  const digits = formatCountdownDigits(nodeA.phaseRemainingSec);
  const sec = Math.max(1, Math.ceil(nodeA.phaseRemainingSec - 1e-6));

  if (nodeA.mainLamp === 'GREEN_COUNTDOWN') {
    if (nodeA.crossRedCountdownSec !== null) {
      const crossRedDigits = formatCountdownDigits(nodeA.crossRedCountdownSec);
      return {
        phaseIndex: 2,
        badge: '8S XANH + 3S VÀNG + 2S ĐỎ • KÍCH ĐỎ 8S',
        headline: 'Đang ở 3s cuối xanh — Đèn đỏ Đường cắt A bắt đầu đếm ngược 8s',
        subtitle: `Trục chính còn ${sec}s xanh cuối (${digits}, 03 → 01); đèn đỏ Đường cắt A đếm ${crossRedDigits} (từ 8s) qua 3s vàng và 2s toàn đỏ.`,
        tone: 'warning',
      };
    }
    return {
      phaseIndex: 2,
      badge: '8S XANH + 3S VÀNG + 2S ĐỎ • BÁO CHUYỂN PHA',
      headline: 'Cặp camera báo quá ngưỡng PWBP — Chạy 8 giây cuối xanh đếm ngược',
      subtitle: `Còn ${sec}s xanh cuối (${digits}, 08 → 01); chạm 3s cuối sẽ kích đèn đỏ Đường cắt A đếm từ 8s trước khi sang 3s vàng và 2s toàn đỏ.`,
      tone: 'warning',
    };
  }

  const crossRedDigits =
    nodeA.crossRedCountdownSec !== null ? formatCountdownDigits(nodeA.crossRedCountdownSec) : '05';
  return {
    phaseIndex: 2,
    badge: '8S XANH + 3S VÀNG + 2S ĐỎ • ĐÈN VÀNG 3S',
    headline: 'Đèn vàng 3 giây — Đèn đỏ Đường cắt A tiếp tục đếm ngược (05 → 03)',
    subtitle: `Còn ${sec}s vàng (${digits}, 03 → 01); đèn đỏ Đường cắt A ở mốc ${crossRedDigits} (05 → 03) trước khi vào 2s toàn đỏ bảo vệ Nút A.`,
    tone: 'warning',
  };
}

function describeMainRedPhase(nodeA: IntersectionSignalState): PhaseNarration {
  if (nodeA.crossLamp === 'GREEN_COUNTDOWN' || nodeA.crossLamp === 'YELLOW') {
    const mainRedInfo =
      nodeA.mainRedCountdownSec !== null
        ? ` (đỏ Trục chính đang đếm ${formatCountdownDigits(nodeA.mainRedCountdownSec)}s về 01)`
        : '';
    return {
      phaseIndex: 4,
      badge: 'GIẢI TỎA & PHỤC HỒI',
      headline: 'Nút B xả vơi đoạn nối — Nút A chuẩn bị trả xanh an toàn cho Trục chính',
      subtitle: `Áp lực PWBP đã hạ dưới ngưỡng giải tỏa; pha Đường cắt A hoàn tất 8s xanh + 3s vàng + 2s toàn đỏ${mainRedInfo} trước khi mở lại Trục chính.`,
      tone: 'active',
    };
  }
  return {
    phaseIndex: 3,
    badge: 'GIỮ ĐỎ • SẠCH NÚT A',
    headline: 'Trục chính giữ Đỏ sau 2s toàn đỏ — Lòng nút A sạch 100%, Đường cắt A thông thoáng',
    subtitle:
      'Nút A giữ Đỏ chặn dòng nạp mới trong khi Nút B ưu tiên mở xanh xả đoạn nối, loại bỏ hoàn toàn khóa cứng.',
    tone: 'success',
  };
}

function describeGreenFreePhase(world: WorldState): PhaseNarration {
  if (world.occupancy.normalizedPressure >= 0.2 || world.occupancy.queueLengthM >= 25) {
    return {
      phaseIndex: 1,
      badge: 'SÓNG DÂNG NGƯỢC • CAMERA ĐẦU–CUỐI',
      headline: 'Hàng chờ từ Nút B dâng ngược — Áp lực PWBP đang tăng',
      subtitle:
        'Camera B (50–100m) và Camera A (0–50m) cộng dồn mật độ diện tích theo trọng số vị trí wₖ để kích hoạt cắt pha sớm.',
      tone: 'active',
    };
  }

  return {
    phaseIndex: 0,
    badge: 'LƯU THÔNG • GIÁM SÁT PWBP',
    headline: 'Cụm 2 nút A → B lưu thông ổn định — Camera đầu–cuối đang trực',
    subtitle:
      'Đo mật độ diện tích 10 ô × 10m cho dòng xe máy phi làn, sẵn sàng kích hoạt 8s xanh + 3s vàng + 2s toàn đỏ khi quá ngưỡng.',
    tone: 'success',
  };
}

export function describePhase(world: WorldState): PhaseNarration {
  if (world.mode === 'BASELINE') {
    return describeBaselinePhase(world);
  }

  const { nodeA } = world.signal;
  if (nodeA.failsafeFallbackActive || !world.occupancy.cameraOnline) {
    return {
      phaseIndex: 0,
      badge: 'FAIL-SAFE • MẤT TÍN HIỆU CAMERA',
      headline: 'Tạm quay về chu kỳ cố định an toàn (vẫn giữ 8s xanh + 3s vàng + 2s toàn đỏ)',
      subtitle:
        'Khi mất dữ liệu camera đầu–cuối, bộ điều khiển tự chuyển chu kỳ nền và giữ nguyên bất biến đếm ngược.',
      tone: 'warning',
    };
  }

  if (nodeA.allRedNextAxis !== null) {
    return describeAllRedPhase(nodeA);
  }
  if (nodeA.mainLamp === 'GREEN_COUNTDOWN' || nodeA.mainLamp === 'YELLOW') {
    return describeMainCountdownOrYellow(nodeA);
  }
  if (nodeA.mainLamp === 'RED') {
    return describeMainRedPhase(nodeA);
  }
  return describeGreenFreePhase(world);
}
