import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabaseClient";
import { Navigate, useParams } from "react-router-dom";
const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { lng = "pl" } = useParams();
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;

      if (user) {
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }

      setIsLoading(false);
    };

    checkUser();
  }, []);

  if (isLoading) {
    return <div>Loading...</div>; // albo spinner
  }

  if (!isLoggedIn) {
    // Trasa logowania ma prefiks języka; samo "/login" pasowało do "/:lng" i wracało tutaj (pusta strona)
    return <Navigate to={`/${lng}/login`} replace />;
  }
  return children;
};

export default ProtectedRoute;
