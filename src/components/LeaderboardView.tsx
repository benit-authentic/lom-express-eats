import { useState, useEffect } from 'react';
import { Trophy, Medal, Star, RotateCcw, Loader2 } from 'lucide-react';
import { adminService } from '@/api';
import { toast } from '@/hooks/use-toast';

interface TopClient {
  _id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  totalOrders: number;
  totalSpent: number;
  loyaltyPoints: number;
}

interface LeaderboardEntry {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  points: number;
  ordersCount: number;
  rank?: number;
}

export const LeaderboardView = () => {
  const [topClients, setTopClients] = useState<TopClient[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [activeTab, setActiveTab] = useState<'top' | 'leaderboard'>('leaderboard');

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [leaderboardRes, topClientsRes] = await Promise.all([
        adminService.getLeaderboard(),
        adminService.getTopClients(10),
      ]);
      setLeaderboard(leaderboardRes.data.leaderboard || []);
      setTopClients(topClientsRes.data.topClients || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleResetSeason = async () => {
    if (
      !confirm(
        'Êtes-vous sûr de vouloir réinitialiser la saison ?\nCeci remettra à zéro tous les points de fidélité.'
      )
    )
      return;

    setIsResetting(true);
    try {
      await adminService.resetSeason();
      toast({
        title: 'Saison réinitialisée',
        description: 'Les points de fidélité ont été remis à zéro',
      });
      fetchData();
    } catch (error) {
      toast({
        title: 'Erreur',
        description: 'Impossible de réinitialiser la saison',
        variant: 'destructive',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 2:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 3:
        return <Medal className="h-6 w-6 text-amber-700" />;
      default:
        return <span className="text-lg font-bold text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-500/10 border-yellow-500/20';
      case 2:
        return 'bg-gray-400/10 border-gray-400/20';
      case 3:
        return 'bg-amber-700/10 border-amber-700/20';
      default:
        return 'bg-muted border-border';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Programme de fidélité</h2>
          <p className="text-sm text-muted-foreground">
            Classement et meilleurs clients
          </p>
        </div>
        <button
          onClick={handleResetSeason}
          disabled={isResetting}
          className="flex items-center gap-2 px-4 py-2.5 bg-destructive/10 text-destructive hover:bg-destructive/20 rounded-xl font-semibold disabled:opacity-50"
        >
          {isResetting ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <RotateCcw className="h-5 w-5" />
          )}
          Réinitialiser la saison
        </button>
      </div>

      <div className="flex gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'leaderboard'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          🏆 Classement
        </button>
        <button
          onClick={() => setActiveTab('top')}
          className={`px-6 py-3 font-semibold border-b-2 transition-colors ${
            activeTab === 'top'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          💎 Meilleurs clients
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        </div>
      ) : activeTab === 'leaderboard' ? (
        leaderboard.length === 0 ? (
          <div className="text-center py-12">
            <Trophy className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Aucun participant au classement</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {leaderboard.map((entry, index) => {
              const rank = index + 1;
              return (
                <div
                  key={entry.userId}
                  className={`card-elevated border-2 ${getRankBadge(rank)} p-6 animate-fade-in`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 flex items-center justify-center">
                      {getRankIcon(rank)}
                    </div>

                    <div className="flex-1">
                      <h3 className="font-bold text-lg">
                        {entry.firstName && entry.lastName
                          ? `${entry.firstName} ${entry.lastName}`
                          : entry.email?.split('@')[0] || 'Utilisateur'}
                      </h3>
                      <p className="text-sm text-muted-foreground">{entry.email || '-'}</p>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center gap-2 justify-end mb-1">
                        <Star className="h-5 w-5 text-primary fill-primary" />
                        <p className="text-2xl font-bold text-primary">
                          {entry.points || 0}
                        </p>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {entry.ordersCount || 0} commande{(entry.ordersCount || 0) > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : topClients.length === 0 ? (
        <div className="text-center py-12">
          <Star className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Aucun client</p>
        </div>
      ) : (
        <div className="card-elevated">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-6 py-4 text-left text-sm font-semibold">Client</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold">Commandes</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold">Dépenses totales</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold">Points fidélité</th>
                </tr>
              </thead>
              <tbody>
                {topClients.map((client, index) => (
                  <tr
                    key={client._id}
                    className="border-b border-border last:border-0 hover:bg-muted/50"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                          #{index + 1}
                        </span>
                        <div>
                          <p className="font-medium">
                            {client.firstName && client.lastName
                              ? `${client.firstName} ${client.lastName}`
                              : client.email?.split('@')[0] || 'Client'}
                          </p>
                          <p className="text-sm text-muted-foreground">{client.email || '-'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-semibold">{client.totalOrders || 0}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="font-bold text-primary">
                        {(client.totalSpent || 0).toLocaleString()} FCFA
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center gap-1.5 justify-end">
                        <Star className="h-4 w-4 text-primary fill-primary" />
                        <span className="font-semibold">{client.loyaltyPoints || 0}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
