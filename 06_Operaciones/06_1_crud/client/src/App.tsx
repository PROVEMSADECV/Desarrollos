import React, { useState, useEffect } from 'react';
import './App.css';
import axios from 'axios';

type Entry = {
  ID: number;
  Name: string;
  Email: string;
};

function App() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [editing, setEditing] = useState<Entry | null>(null);

  // Fetch data from Google Sheets via Apps Script
  const fetchData = async () => {
    const response = await axios.get('/api/getData');
    setEntries(response.data);
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await axios.post('/api/updateData', { ...editing, Name: name, Email: email });
    } else {
      await axios.post('/api/addData', { name, email });
    }
    setName('');
    setEmail('');
    setEditing(null);
    fetchData();
  };

  // Handle edit button
  const handleEdit = (entry: Entry) => {
    setEditing(entry);
    setName(entry.Name);
    setEmail(entry.Email);
  };

  // Handle delete button
  const handleDelete = async (id: number) => {
    await axios.post('/api/deleteData', { id });
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="App">
      <h1>CRUD App with Google Sheets</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
        />
        <button type="submit">{editing ? 'Update' : 'Add'}</button>
      </form>

      <ul>
        {entries.map((entry) => (
          <li key={entry.ID}>
            {entry.Name} ({entry.Email}){' '}
            <button onClick={() => handleEdit(entry)}>Edit</button>
            <button onClick={() => handleDelete(entry.ID)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
