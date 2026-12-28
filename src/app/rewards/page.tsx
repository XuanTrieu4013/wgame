import { getCurrentUser } from "@/lib/auth";
import { getUserWalletAndInventory, listRewards } from "@/lib/db";
import { RewardsStoreClient } from "@/components/RewardsStoreClient";

export const dynamic = "force-dynamic";

export default async function RewardsPage() {
  const [user, rewards] = await Promise.all([getCurrentUser(), listRewards(false)]);
  const wallet = user ? await getUserWalletAndInventory(user.id) : null;

  return (
    <RewardsStoreClient
      isLoggedIn={Boolean(user)}
      initialRewards={rewards}
      initialWallet={wallet}
    />
  );
}
