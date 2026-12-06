import { Link, useLocation } from "react-router";

type classN = {
  className?: string;
};
export default function Navebar({ className }: classN) {
  const links = [
    { label: "Home", path: "/" },
    { label: "Explore", path: "/explore" },
    { label: "Profile", path: "/profile" },
    { label: "Gifts", path: "/gifts" },
  ];
  const location = useLocation();
  // const isActive = location.pathname;
  return (
    <>
      <div className="nav-container text-center flex">
        <div className="up-banner">
          <div className="logo text-start ">
            <img src="/public/logo_white.png" alt="Logo" className="scale-75" />
          </div>
        </div>
        <div className="w-[40%] text-center">
          <div className="flex justify-center mt-10 ">
            {links.map((link) => (
              <div
                style={{
                  background: location.pathname === link.path ? "#FC8238" : "",
                }}
                className={`m-2  rounded-[10px] p-1 ${className || ""}`}
                key={link.path}
              >
                <Link to={link.path}>{link.label}</Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
