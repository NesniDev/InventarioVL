import { Outlet } from "react-router-dom";
import Sidebar from "./components/SideBar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
    <div className="flex w-full min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto bg-background">
        <Outlet />
      </main>
    </div>
    </QueryClientProvider>
  );
}

export default App;
