import { Outlet } from "react-router";
import Navebar from "../components/NaveBar";

export default function MainLayout() {
  return (
    <>
      <Navebar />
      <main>
        <Outlet />
      </main>
    </>
  );
}
