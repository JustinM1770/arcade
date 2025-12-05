import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CreditCard, Ticket, Trophy, User, AlertCircle, CheckCircle, RefreshCw, Plus } from 'lucide-react';

const RFIDGameSystem = () => {
  const [currentCard, setCurrentCard] = useState(null);
  const [gameActive, setGameActive] = useState(false);
  const [score, setScore] = useState(0);
  const [gameTime, setGameTime] = useState(0);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('info');
  const [allUsers, setAllUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ rfid: '', user: '', initialScore: 50 });

  // Configuración
  const API_BASE = 'http://192.168.1.100/arcade'; // Ajusta a tu servidor
  const GAME_COST = 5;
  const GAME_DURATION = 30;
  const TICKET_RATE = 10;

  // Cargar datos al iniciar
  useEffect(() => {
    loadAllUsers();
    loadStats();
    const interval = setInterval(loadStats, 30000); // Actualizar stats cada 30s
    return () => clearInterval(interval);
  }, []);

  // Timer del juego
  useEffect(() => {
    let timer;
    if (gameActive && gameTime > 0) {
      timer = setInterval(() => {
        setGameTime(prev => {
          if (prev <= 1) {
            endGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [gameActive, gameTime]);

  const showMessage = (msg, type = 'info') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(''), 4000);
  };

  const loadAllUsers = async () => {
    try {
      const response = await fetch(`${API_BASE}/get_all_users.php`);
      const data = await response.json();
      if (data.success) {
        setAllUsers(data.users);
      }
    } catch (error) {
      console.error('Error cargando usuarios:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch(`${API_BASE}/stats.php`);
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  };

  const verifyCard = async (rfid) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/verify_card.php?rfid=${rfid}`);
      const data = await response.json();
      
      if (data.success) {
        setCurrentCard(data);
        showMessage(`¡Bienvenido ${data.user}! Créditos: ${data.score}`, 'success');
        return true;
      } else {
        showMessage(data.error || 'Tarjeta no registrada', 'error');
        return false;
      }
    } catch (error) {
      showMessage('Error conectando con el servidor', 'error');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const startGame = async () => {
    if (!currentCard) {
      showMessage('Escanea tu tarjeta primero', 'error');
      return;
    }

    if (currentCard.score < GAME_COST) {
      showMessage('Créditos insuficientes', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/update_score.php?rfid=${currentCard.rf_id || currentCard.rfid}&score=-${GAME_COST}&action=game_start`
      );
      const data = await response.json();

      if (data.success) {
        setCurrentCard(prev => ({ ...prev, score: data.new_score }));
        setGameActive(true);
        setScore(0);
        setGameTime(GAME_DURATION);
        showMessage('¡Juego iniciado!', 'success');
      } else {
        showMessage('Error al iniciar juego', 'error');
      }
    } catch (error) {
      showMessage('Error conectando con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  const endGame = async () => {
    setGameActive(false);
    const tickets = Math.floor(score / TICKET_RATE);

    try {
      const response = await fetch(
        `${API_BASE}/update_score.php?rfid=${currentCard.rf_id || currentCard.rfid}&score=${tickets}&action=game_end`
      );
      const data = await response.json();

      if (data.success) {
        setCurrentCard(prev => ({ ...prev, score: data.new_score }));
        showMessage(`¡Juego terminado! ${score} puntos = ${tickets} tickets ganados`, 'success');
        loadAllUsers();
        loadStats();
      }
    } catch (error) {
      showMessage('Error actualizando puntuación', 'error');
    }
  };

  const handleClick = () => {
    if (!gameActive) return;
    const points = Math.floor(Math.random() * 20) + 10;
    setScore(prev => prev + points);
  };

  const rechargeCredits = async (amount) => {
    if (!currentCard) {
      showMessage('Escanea tu tarjeta primero', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/recharge_credits.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfid: currentCard.rf_id || currentCard.rfid,
          amount: amount
        })
      });
      const data = await response.json();

      if (data.success) {
        setCurrentCard(prev => ({ ...prev, score: data.new_score }));
        showMessage(`${amount} créditos agregados`, 'success');
        loadAllUsers();
      } else {
        showMessage(data.error || 'Error en recarga', 'error');
      }
    } catch (error) {
      showMessage('Error conectando con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  const registerNewCard = async () => {
    if (!newUserForm.rfid || !newUserForm.user) {
      showMessage('Completa todos los campos', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/register_card.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rfid: newUserForm.rfid,
          user: newUserForm.user,
          score: newUserForm.initialScore
        })
      });
      const data = await response.json();

      if (data.success) {
        showMessage('Tarjeta registrada exitosamente', 'success');
        setNewUserForm({ rfid: '', user: '', initialScore: 50 });
        loadAllUsers();
      } else {
        showMessage(data.error || 'Error al registrar', 'error');
      }
    } catch (error) {
      showMessage('Error conectando con el servidor', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-red-500 p-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-white text-center mb-6 drop-shadow-lg">
          🎮 Sistema ClassArcade RFID RC522
        </h1>

        {message && (
          <Alert className={`mb-4 ${
            messageType === 'error' ? 'bg-red-100 border-red-400' : 
            messageType === 'success' ? 'bg-green-100 border-green-400' : 
            'bg-blue-100 border-blue-400'
          }`}>
            {messageType === 'success' ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}

        {/* Estadísticas Globales */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-white/95">
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Total Usuarios</p>
                  <p className="text-3xl font-bold text-blue-600">{stats.total_users}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/95">
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Créditos Totales</p>
                  <p className="text-3xl font-bold text-green-600">{stats.total_score}</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/95">
              <CardContent className="pt-6">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Top Jugador</p>
                  <p className="text-lg font-bold text-purple-600">{stats.top_user?.user}</p>
                  <p className="text-sm text-gray-500">{stats.top_user?.score} pts</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/95">
              <CardContent className="pt-6 text-center">
                <button
                  onClick={loadAllUsers}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Actualizar
                </button>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          {/* Lector RFID */}
          <Card className="bg-white/95 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="text-blue-600" />
                Lector RFID RC522
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-sm text-gray-600">Simular lectura de tarjeta:</p>
                <input
                  type="text"
                  placeholder="Ingresa RFID (ej: A1B2C3D4)"
                  className="w-full p-2 border rounded"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      verifyCard(e.target.value.toUpperCase());
                      e.target.value = '';
                    }
                  }}
                />
                <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                  <strong>Hardware:</strong> Arduino + RC522
                  <br />
                  SDA→10, SCK→13, MOSI→11, MISO→12, RST→9
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Info Jugador */}
          <Card className="bg-white/95 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="text-green-600" />
                Jugador Actual
              </CardTitle>
            </CardHeader>
            <CardContent>
              {currentCard ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Nombre:</p>
                    <p className="text-xl font-bold">{currentCard.user}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Créditos:</p>
                    <p className="text-2xl font-bold text-green-600">{currentCard.score}</p>
                  </div>
                  <div className="pt-2 border-t">
                    <p className="text-xs text-gray-500 mb-2">Recargar:</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => rechargeCredits(10)}
                        disabled={loading}
                        className="flex-1 px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm disabled:opacity-50"
                      >
                        +10
                      </button>
                      <button
                        onClick={() => rechargeCredits(50)}
                        disabled={loading}
                        className="flex-1 px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm disabled:opacity-50"
                      >
                        +50
                      </button>
                      <button
                        onClick={() => rechargeCredits(100)}
                        disabled={loading}
                        className="flex-1 px-3 py-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm disabled:opacity-50"
                      >
                        +100
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400 text-center py-8">Escanea tarjeta</p>
              )}
            </CardContent>
          </Card>

          {/* Estadísticas de Juego */}
          <Card className="bg-white/95 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="text-yellow-600" />
                Estadísticas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Puntaje Actual:</p>
                <p className="text-3xl font-bold text-purple-600">{score}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Tickets a ganar:</p>
                <p className="text-xl font-bold text-yellow-600 flex items-center gap-1">
                  <Ticket className="w-5 h-5" />
                  {Math.floor(score / TICKET_RATE)}
                </p>
              </div>
              {gameActive && (
                <div className="pt-2 border-t">
                  <p className="text-sm text-gray-600">Tiempo:</p>
                  <p className="text-3xl font-bold text-red-600">{gameTime}s</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Área de Juego */}
        <Card className="bg-white/95 backdrop-blur mb-6">
          <CardHeader>
            <CardTitle className="text-center">🎯 Área de Juego</CardTitle>
          </CardHeader>
          <CardContent>
            {!gameActive ? (
              <div className="text-center py-12">
                <button
                  onClick={startGame}
                  disabled={loading || !currentCard}
                  className="px-8 py-4 bg-gradient-to-r from-green-500 to-blue-500 text-white text-xl font-bold rounded-xl hover:from-green-600 hover:to-blue-600 transform hover:scale-105 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  🎮 Iniciar Juego ({GAME_COST} créditos)
                </button>
                <p className="mt-4 text-gray-600">
                  ¡Haz clic rápido durante {GAME_DURATION} segundos!
                </p>
              </div>
            ) : (
              <div
                onClick={handleClick}
                className="h-96 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center cursor-pointer hover:from-blue-500 hover:to-purple-600 transition-all active:scale-95"
              >
                <div className="text-center text-white">
                  <p className="text-6xl font-bold mb-4">{score}</p>
                  <p className="text-2xl">¡HAZ CLIC!</p>
                  <p className="text-xl mt-2">⏱️ {gameTime}s</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Registrar Nueva Tarjeta */}
          <Card className="bg-white/95 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="text-green-600" />
                Registrar Nueva Tarjeta
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="RFID (ej: A1B2C3D4)"
                  value={newUserForm.rfid}
                  onChange={(e) => setNewUserForm({...newUserForm, rfid: e.target.value.toUpperCase()})}
                  className="w-full p-2 border rounded"
                />
                <input
                  type="text"
                  placeholder="Nombre de usuario"
                  value={newUserForm.user}
                  onChange={(e) => setNewUserForm({...newUserForm, user: e.target.value})}
                  className="w-full p-2 border rounded"
                />
                <input
                  type="number"
                  placeholder="Créditos iniciales"
                  value={newUserForm.initialScore}
                  onChange={(e) => setNewUserForm({...newUserForm, initialScore: parseInt(e.target.value) || 0})}
                  className="w-full p-2 border rounded"
                />
                <button
                  onClick={registerNewCard}
                  disabled={loading}
                  className="w-full px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                >
                  Registrar Tarjeta
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Usuarios */}
          <Card className="bg-white/95 backdrop-blur">
            <CardHeader>
              <CardTitle>👥 Usuarios Registrados</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-80 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b">
                      <th className="text-left p-2">Usuario</th>
                      <th className="text-left p-2">RFID</th>
                      <th className="text-right p-2">Créditos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map(user => (
                      <tr key={user.Id} className="border-b hover:bg-gray-50">
                        <td className="p-2 font-semibold">{user.user}</td>
                        <td className="p-2 font-mono text-xs">{user.rf_id}</td>
                        <td className="p-2 text-right text-green-600 font-bold">{user.score}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RFIDGameSystem;