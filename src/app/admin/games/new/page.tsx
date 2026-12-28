import { AdminGameForm } from "@/components/AdminGameForm";

export default function AdminNewGamePage() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-white">Đăng Game Unity WebGL mới</h2>
      <AdminGameForm />
    </div>
  );
}
