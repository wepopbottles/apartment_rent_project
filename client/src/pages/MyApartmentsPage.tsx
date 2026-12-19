import { SERVER_URL } from "../config";

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"

const navigate = useNavigate;

function MyApartmentsPage() {
  const [apartments, setApartments] =
    useState<any[]>([])

  useEffect(() => {
    fetch(
      `${SERVER_URL}/my-apartments`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem(
            "token"
          )}`,
        },
      }
    )
      .then((res) => res.json())
      .then((data) => {
        setApartments(data)
      })
      .catch((err) => console.log(err))
  }, [])

  return (
    <div style={{ padding: 100 }}>
      <h1>Мои объявления</h1>

      {apartments.map((apt) => (
        <div
          key={apt.id}
          style={{
            border: "1px solid #ccc",
            padding: 20,
            marginBottom: 20,
            borderRadius: 10,
          }}
        >
          <h3>{apt.title}</h3>

          <p>{apt.price} ₽</p>
        </div>
      ))}
    </div>
  )
}

export default MyApartmentsPage