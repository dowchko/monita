"use client";
import { useState } from "react";
import {
  Box,
  Button,
  Container,
  TextField,
  Typography,
  IconButton,
  Paper,
} from "@mui/material";
import FormLabel from "@mui/material/FormLabel";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import InputAdornment from "@mui/material/InputAdornment";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import PersonIcon from "@mui/icons-material/Person";

export default function LoginPage() {
  const router = useRouter();
  const [usernameError, setUsernameError] = useState(false);
  const [usernameErrorMessage, setUsernameErrorMessage] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [passwordErrorMessage, setPasswordErrorMessage] = useState("");
  const [showError, setShowError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleClickShowPassword = () => {
    setShowPassword((prev) => !prev);
  };
  const validateInputs = () => {
    const username = document.getElementById("username") as HTMLInputElement;
    const password = document.getElementById("password") as HTMLInputElement;

    let isValid = true;

    if (!username.value || username.value.length < 3) {
      setUsernameError(true);
      setUsernameErrorMessage("Username must be at least 3 characters long.");
      isValid = false;
    } else {
      setUsernameError(false);
      setUsernameErrorMessage("");
    }

    if (!password.value || password.value.length < 3) {
      setPasswordError(true);
      setPasswordErrorMessage("Password must be at least 6 characters long.");
      isValid = false;
    } else {
      setPasswordError(false);
      setPasswordErrorMessage("");
    }

    return isValid;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validateInputs()) return;
    const formData = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      redirect: false,
      username: formData.get("username"),
      password: formData.get("password"),
    });

    if (result?.status === 401) {
      setShowError("Нэвтрэх нэр, нууц үг буруу байна");
    } else if (result?.status === 404) {
      setShowError("Хэрэглэгч олдсонгүй !!!");
    } else if (result?.status === 500) {
      setShowError("Серверийн алдаа !!!");
    } else {
      router.push("/");
    }
  };
  return (
    <Box
      sx={{
        backgroundBlendMode: "overlay",
        backgroundSize: "cover",
        backgroundPosition: "center",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "98vh",
        width: "100%",
        overflowY: "auto",
      }}
    >
      <Container maxWidth="sm">
        <Box
          sx={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: 2,
          }}
        >
          <Paper
            sx={{
              width: "100%",
              maxWidth: 400,
              p: { xs: 3, sm: 4 },
              display: "flex",
              flexDirection: "column",
              gap: 3,
            }}
          >
            <Box>
              <Typography variant="h1" component="h1">
                Gift Monitor
              </Typography>
              <Typography color="text.secondary">
                Sign in to continue
              </Typography>
            </Box>
            <Box component="form" onSubmit={handleSubmit}>
              <FormLabel htmlFor="username" sx={{ mb: 0.8 }}>
                Username
              </FormLabel>
              <TextField
                id="username"
                type="text"
                name="username"
                placeholder="username"
                required
                fullWidth
                variant="outlined"
                error={usernameError}
                helperText={usernameError ? usernameErrorMessage : ""}
                sx={{ backgroundColor: "#e0e0e0", borderRadius: "4px", mb: 3 }}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <PersonIcon />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <FormLabel htmlFor="password" sx={{ mb: 0.8 }}>
                Password
              </FormLabel>
              <TextField
                name="password"
                placeholder="••••••"
                type={showPassword ? "text" : "password"}
                id="password"
                required
                fullWidth
                variant="outlined"
                error={passwordError}
                helperText={passwordError ? passwordErrorMessage : ""}
                sx={{ backgroundColor: "#e0e0e0", borderRadius: "4px", mb: 5 }}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={handleClickShowPassword}>
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              {showError && (
                <Box
                  sx={{
                    color: "red",
                    mb: 2,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  {showError}
                </Box>
              )}

              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, py: 1.2 }}
              >
                Нэвтрэх
              </Button>
            </Box>
          </Paper>
        </Box>
        {/* <Paper
          elevation={6}
          sx={{
            p: 4,
            borderRadius: 3,
            backgroundColor: "rgba(255,255,255,0.9)",
          }}
        >
          <Typography
            variant="h5"
            align="center"
            fontWeight="bold"
            gutterBottom
          >
            ЗЭЭЛИЙН МЭДЭЭЛЛИЙН САН
          </Typography>
        </Paper> */}
      </Container>
    </Box>
  );
}
