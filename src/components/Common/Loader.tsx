import { Loader } from "lucide-react";
const AppLoader = () => {
  return (
    <div className="flex h-screen w-full justify-center bg-[#FAF9F5] items-center">
      <Loader className="animate-spin text-[#F0EEE6]" />
    </div>
  );
};
export default AppLoader;
