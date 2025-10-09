// Simple test script to test POST endpoints
import fetch from 'node-fetch';

const baseUrl = 'http://localhost:4000/api';

// Test creating a new user
async function testCreateUser() {
  try {
    const response = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-correlation-id': 'test-create-user-123'
      },
      body: JSON.stringify({
        name: 'Test User',
        email: 'test@example.com'
      })
    });

    const data = await response.json();
    console.log('Create user response:', data);
  } catch (error) {
    console.error('Error creating user:', error);
  }
}

// Test error simulation
async function testErrorSimulation() {
  try {
    const response = await fetch(`${baseUrl}/simulate-error`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-correlation-id': 'test-error-456'
      },
      body: JSON.stringify({
        type: 'validation'
      })
    });

    const data = await response.json();
    console.log('Error simulation response:', data);
  } catch (error) {
    console.error('Error in simulation:', error);
  }
}

// Run tests
console.log('Testing API endpoints...');
testCreateUser();
setTimeout(testErrorSimulation, 1000);