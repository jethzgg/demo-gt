import { isVehicleBlockingOpposite } from '../core/geometry';
import type { WorldState } from '../core/types';

export interface PhaseNarration {
  readonly phaseIndex: 0 | 1 | 2 | 3 | 4;
  readonly badge: string;
  readonly headline: string;
  readonly subtitle: string;
  readonly tone: 'neutral' | 'warning' | 'active' | 'danger' | 'success';
}

export function describePhase(world: WorldState): PhaseNarration {
  if (world.mode === 'BASELINE') {
    if (world.vehicles.some(isVehicleBlockingOpposite)) {
      return {
        phaseIndex: 3,
        badge: 'HIỆN TRẠNG • TẮC NGANG',
        headline: 'Một xe tải chờ chắn, cả chiều ngược lại phải dừng',
        subtitle:
          'Không có đèn đỏ sớm, xe tải 12m dừng sau hàng chờ trước barie làm thùng xe chắn ngang 2 làn đi thẳng trên đường chính.',
        tone: 'danger',
      };
    }
    if (world.barrier.phase !== 'OPEN') {
      return {
        phaseIndex: 3,
        badge: 'HIỆN TRẠNG • ĐÓNG CHẮN',
        headline: 'Barie đang đóng nhưng đèn rẽ trái vẫn xanh tự do',
        subtitle:
          'Phương tiện tiếp tục rẽ trái qua làn đối diện vào khoảng đệm 18m trước rào chắn đường ngang.',
        tone: 'warning',
      };
    }
    return {
      phaseIndex: 0,
      badge: 'HIỆN TRẠNG • CHƯA DỰ BÁO',
      headline: 'Đèn rẽ trái xanh tự do — Chưa kết nối dự báo tàu',
      subtitle:
        'Các dòng xe rẽ trái vào đường nhánh và đi thẳng trên đường chính lưu thông bình thường.',
      tone: 'neutral',
    };
  }

  const { leftTurnLamp, phaseRemainingSec } = world.signal;
  const { status, etaToTrainSec } = world.prediction;
  const isShuntingCancelled = status === 'CANCELLED_SHUNTING';
  const isFallback = status === 'FALLBACK_LOCAL';

  switch (leftTurnLamp) {
    case 'GREEN_COUNTDOWN': {
      const sec = Math.max(1, Math.ceil(phaseRemainingSec));
      return {
        phaseIndex: 1,
        badge: isFallback ? 'DỰ PHÒNG CHUÔNG TẠI NÚT' : 'BÁO TRƯỚC • 8S CUỐI XANH',
        headline: 'Phát hiện tàu sắp tới: Chạy 8 giây cuối xanh có đếm ngược',
        subtitle: `Còn ${sec}s xanh cuối (08 → 01) trước khi chuyển 3s vàng; không ngắt xanh đột ngột.`,
        tone: 'warning',
      };
    }

    case 'YELLOW': {
      const sec = Math.max(1, Math.ceil(phaseRemainingSec));
      return {
        phaseIndex: 1,
        badge: 'CHUYỂN PHA AN TOÀN • 3S VÀNG',
        headline: 'Đèn vàng chuyển tiếp (3 giây) trước khi khóa rẽ trái',
        subtitle: `Còn ${sec}s vàng (03 → 01). Xe sát vạch thoát qua nút; xe sau dừng gọn trước vạch dừng đường chính.`,
        tone: 'warning',
      };
    }

    case 'RED_CLEARANCE': {
      if (isShuntingCancelled) {
        return {
          phaseIndex: 2,
          badge: 'HỦY DỒN TOA • ĐỎ TỐI THIỂU',
          headline: 'Đỏ sớm giữ tối thiểu 5s sau khi hủy cảnh báo tàu dồn toa',
          subtitle:
            'Đầu máy dồn toa đã dừng hoặc lùi lại; hệ thống giữ nhịp xả an toàn rồi trả pha xanh bình thường.',
          tone: 'active',
        };
      }
      return {
        phaseIndex: 2,
        badge: 'ĐỎ SỚM • XẢ DÒNG XE CŨ',
        headline: 'Đỏ sớm chặn dòng xe mới — Đang xả dòng xe cũ qua ray',
        subtitle:
          'Xe đã vượt vạch dừng tiếp tục xả sạch qua đường ray; xe mới dừng gọn dọc làn chờ trên đường chính.',
        tone: 'active',
      };
    }

    case 'RED_GATE_CLOSED': {
      return {
        phaseIndex: 3,
        badge: 'ĐÓNG CHẮN • TRỤC CHÍNH THÔNG',
        headline: 'Barie đóng — Vùng trước rào trống, trục đường chính thông suốt',
        subtitle:
          'Không còn xe kẹt trên ray hay vắt ngang làn đối diện; 2 chiều đi thẳng đường chính giữ XANH liên tục.',
        tone: 'success',
      };
    }

    case 'RED_RECOVERY': {
      const sec = Math.max(1, Math.ceil(phaseRemainingSec));
      return {
        phaseIndex: 4,
        badge: 'MỞ CHẮN • PHỤC HỒI',
        headline: `Barie vừa mở — Giữ Đỏ phục hồi ${sec}s để ổn định nút giao`,
        subtitle:
          'Đảm bảo mặt đường ngang thông thoáng trước khi mở lại pha đèn rẽ trái.',
        tone: 'active',
      };
    }

    case 'GREEN_FREE': {
      if (isShuntingCancelled) {
        return {
          phaseIndex: 0,
          badge: 'ĐÃ HỦY TÀU DỒN TOA',
          headline: 'Đã lọc tàu dồn toa — Nhả pha rẽ trái xanh bình thường',
          subtitle:
            'Không gây đèn đỏ giả kéo dài khi đầu máy chỉ dồn toa gần đường ngang.',
          tone: 'success',
        };
      }
      if (status === 'APPROACHING' && etaToTrainSec !== null) {
        return {
          phaseIndex: 0,
          badge: 'DỰ BÁO THƯỢNG LƯU ĐANG THEO DÕI',
          headline: `Cảm biến phát hiện tàu tới sau ~${Math.ceil(etaToTrainSec)}s`,
          subtitle:
            'Tính động T_ETA = khoảng cách / vận tốc để kích hoạt đúng 8s cuối xanh + 3s vàng.',
          tone: 'neutral',
        };
      }
      return {
        phaseIndex: 0,
        badge: 'BÌNH THƯỜNG • SẴN SÀNG',
        headline: 'Đường sắt trống — Pha rẽ trái và đi thẳng cùng XANH',
        subtitle:
          'Hệ thống dự báo 2 tầng đang trực giám sát nút giao cắt đường sắt.',
        tone: 'success',
      };
    }
  }
}
