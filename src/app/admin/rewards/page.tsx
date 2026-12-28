import { listRewards } from "@/lib/db";
import { AdminRewardsClient } from "@/components/AdminRewardsClient";

export const dynamic = "force-dynamic";

export default async function AdminRewardsPage() {
  const rewards = await listRewards(true);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-white">Quản lý Quà tặng & W-Points</h1>
        <p className="text-xs text-zinc-400">
          Tạo vật phẩm đồng bộ vào mọi game Unity (theo mã SDK) hoặc Giftcode đổi thưởng
        </p>
      </div>
      <AdminRewardsClient initialRewards={rewards} />
    </div>
  );
}
