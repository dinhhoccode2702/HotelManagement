import { BookOpen, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { CollapsibleSection } from '../../shared/components/CollapsibleSection';
import type {
  HotelDatasetProfile,
  HotelState,
  RmsDecision,
} from '../../shared/types/rms';
import { formatMoney } from '../../shared/utils/format';
import {
  SeasonalAdvisorPanel,
  type SeasonalApplyPatch,
} from './SeasonalAdvisorPanel';

interface ModelGuideProps {
  activeProfile: HotelDatasetProfile;
  hotelState: HotelState;
  decision: RmsDecision;
  onApplySeasonalConfig?: (patch: SeasonalApplyPatch) => Promise<void>;
  isSyncing?: boolean;
}

export function ModelGuide({
  activeProfile,
  hotelState,
  decision,
  onApplySeasonalConfig,
  isSyncing = false,
}: ModelGuideProps) {
  const topSeg = decision.segments[0];
  const otaSeg = decision.segments.find((s) => s.segment_id === 'online_ta') ?? topSeg;
  const currency = activeProfile.currency;

  return (
    <div className="space-y-6">
      <SeasonalAdvisorPanel
        activeProfile={activeProfile}
        onApplyRecommendation={onApplySeasonalConfig}
        isApplying={isSyncing}
      />

      {/* Concise 3-Column Management Recommendations */}
      <div className="rounded-2xl border border-[#E7DFD5] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">
            Ba khuyến nghị thực tế cho quản lý khách sạn
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 text-xs text-slate-700 md:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <div className="font-bold text-slate-900">1. Mùa thấp điểm</div>
            <p className="mt-1">
              Cứ bán tự do (FCFS). Còn thừa nhiều phòng thì giữ phòng không có ích.
            </p>
          </div>
          <div className="rounded-xl bg-sky-50 p-3.5">
            <div className="font-bold text-sky-900">2. Mùa cao điểm</div>
            <p className="mt-1 text-sky-950">
              Dùng EMSR-b cập nhật hằng ngày; chốt hạn ngạch đoàn/đại lý và khóa kênh giá thấp khi chạm giới hạn.
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3.5">
            <div className="font-bold text-emerald-900">3. Trong 30 ngày cuối</div>
            <p className="mt-1 text-emerald-950">
              Dùng bảng giá động theo số phòng còn trống: còn ít phòng thì tăng giá, còn nhiều thì giữ giá gốc.
            </p>
          </div>
        </div>
      </div>

      {/* Collapsible Math Formulas & Research Limitations */}
      <CollapsibleSection
        title="Công thức toán học & Giới hạn mô hình nghiên cứu"
        subtitle="Xem công thức Littlewood, EMSR-b, Quy hoạch động, Định giá động và phạm vi áp dụng"
        badge="Tài liệu chuyên môn"
        defaultOpen={false}
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              Phương pháp 1 · Slide 4
            </span>
            <span className="font-mono text-xs text-slate-500">Littlewood (1972)</span>
          </div>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            Quy tắc Littlewood (2 hạng phòng)
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Giữ phòng cho phân khúc giá cao nhất ({topSeg?.short_name}) tới khi lợi kỳ vọng bằng giá trung bình nhóm thấp.
          </p>
          <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-100">
            <div>y₁ = μ₁ + σ₁ · Φ⁻¹(1 − p₂ / p₁)</div>
            <div>BL₂ = C − y₁</div>
          </div>
          <div className="mt-3 rounded-xl bg-amber-50/70 p-3 text-xs text-amber-950">
            <strong>Trên {activeProfile.name} (T-{hotelState.days_left}):</strong>
            <div className="mt-1 font-mono">
              p₁ = {formatMoney(topSeg?.base_net_price ?? 0, currency, 1)} · μ₁ ={' '}
              {(topSeg?.expected_remaining_demand ?? 0).toFixed(1)} phòng kỳ vọng
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-800">
              Phương pháp 2 · Slide 5
            </span>
            <span className="font-mono text-xs text-slate-500">Belobaba (1989)</span>
          </div>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            EMSR-b (Expected Marginal Seat Revenue)
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Gộp các phân khúc giá cao j = 1..k, áp Littlewood với phân khúc kế tiếp k+1. Tính lại mỗi ngày.
          </p>
          <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-100">
            <div>yⱼ = μ̄ⱼ + σ̄ⱼ · Φ⁻¹(1 − pⱼ₊₁ / p̄ⱼ)</div>
            <div>BLⱼ₊₁ = C − yⱼ</div>
          </div>
          <div className="mt-3 rounded-xl bg-sky-50/70 p-3 text-xs text-sky-950">
            <strong>Còn {hotelState.remaining_rooms} phòng trống:</strong> mỗi phân khúc nhận hạn ngạch lồng nhau giảm dần theo giá thực nhận.
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
              Phương pháp 3 · Slide 6
            </span>
            <span className="font-mono text-xs text-slate-500">Dynamic Programming</span>
          </div>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            Quy hoạch động (QHĐ) tính ngược T-1 → T-30
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Tính giá trị kỳ vọng V(t,x) và giá trị biên Δ(t,x) của một phòng trống. Khách trả ≥ Δ thì nhận.
          </p>
          <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-100">
            <div>V(t,x) = V(t+1,x) + Σᵢ λᵢ(t) · max(0, pᵢ − Δ)</div>
            <div>Δ(t,x) = V(t,x) − V(t,x−1)</div>
          </div>
          <div className="mt-3 rounded-xl bg-indigo-50/70 p-3 text-xs text-indigo-950">
            <strong>Tại trạng thái hiện tại:</strong>
            <div className="mt-1 font-mono">
              V(T-{hotelState.days_left}, {hotelState.remaining_rooms}) ={' '}
              {formatMoney(decision.expected_future_revenue, currency, 0)} ·{' '}
              <strong>Δ = {formatMoney(decision.shadow_price, currency, 1)}</strong>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              Phương pháp 4 · Slide 7
            </span>
            <span className="font-mono text-xs text-slate-500">Dynamic Pricing</span>
          </div>
          <h3 className="mt-2 text-base font-bold text-slate-900">
            Định giá động theo độ co giãn ε
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            Khách sạn càng đầy (Δ cao), hệ số nhân giá r* càng tăng để tối đa hóa lợi nhuận kỳ vọng.
          </p>
          <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-xs text-slate-100">
            <div>λ(r) = λ(1) · e^(−ε(r − 1))</div>
            <div>r* = 1/ε + Δ / p</div>
          </div>
          <div className="mt-3 rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-950">
            <strong>Với ε = {hotelState.elasticity.toFixed(1)} hiện tại:</strong>
            <div className="mt-1 font-mono">
              Hệ số OTA: <strong>×{(otaSeg?.multiplier ?? 1).toFixed(2)}</strong> ({topSeg?.short_name}: ×
              {(topSeg?.multiplier ?? 1).toFixed(2)})
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations & Limitations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Ba khuyến nghị cho quản lý khách sạn (Slide 17)
            </h3>
          </div>
          <div className="space-y-3 text-xs text-slate-700">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="font-bold text-slate-900">1. Mùa thấp điểm</div>
              <p className="mt-0.5">
                Cứ bán tự do (FCFS). Còn thừa phòng thì giữ phòng không có ích.
              </p>
            </div>
            <div className="rounded-xl bg-sky-50 p-3">
              <div className="font-bold text-sky-900">2. Mùa cao điểm</div>
              <p className="mt-0.5 text-sky-950">
                Dùng EMSR-b cập nhật hằng ngày. Chốt hạn ngạch đoàn, đại lý trước T-30; đóng kênh giá thấp trên Channel Manager khi chạm giới hạn.
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3">
              <div className="font-bold text-emerald-900">3. Trong 30 ngày cuối</div>
              <p className="mt-0.5 text-emerald-950">
                Dùng bảng giá động theo số phòng còn trống: còn ít phòng thì nhân hệ số tăng giá, còn nhiều thì giữ giá gốc.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Phạm vi &amp; Giới hạn nghiên cứu (Slide 16)
            </h3>
          </div>
          <div className="space-y-2.5 text-xs text-slate-700">
            <div className="flex items-start gap-2 rounded-xl border border-slate-100 p-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <strong>Độ co giãn ε là giả định:</strong> Thực tế cần A/B test giá trên website/OTA để đo ε cho từng khách sạn.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-slate-100 p-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <strong>Dữ liệu chỉ có khách đã được nhận:</strong> Cần ghi nhận thêm yêu cầu bị từ chối (unconstrained demand) để hiệu chỉnh λ chính xác hơn.
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-slate-100 p-3">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <div>
                <strong>Khách ở nhiều đêm &amp; Hủy phòng:</strong> Cần mở rộng mô hình mạng lưới nhiều đêm và overbooking khi triển khai thực tế.
              </div>
            </div>
          </div>
        </div>
      </div>
        </div>
      </CollapsibleSection>
    </div>
  );
}
