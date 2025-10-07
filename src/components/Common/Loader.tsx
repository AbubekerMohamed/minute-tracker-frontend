import { Loader } from "lucide-react";
const AppLoader = () => {
  return (
    <div className="flex h-screen w-full justify-center items-center">
      <Loader className="animate-spin" />
    </div>
  );
};
export default AppLoader;
