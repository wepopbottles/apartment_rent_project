import { SERVER_URL } from "../config";

import { useState } from "react"
import { useAuth } from "../context/AuthContext";


function RegisterPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const { login } = useAuth();

  async function handleRegister() {
    try {
      const response = await fetch(
        `${SERVER_URL}/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.error)
        return
      }

      login(data.token, data.user)

      alert("Registration successful")
    } catch (error) {
      console.log(error)
    }
  }

  return (
    <div style={{ padding: 40 }}>
      <h1>Register</h1>

      <input
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <br />
      <br />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <br />
      <br />

      <button onClick={handleRegister}>
        Register
      </button>
    </div>
  )
}

export default RegisterPage