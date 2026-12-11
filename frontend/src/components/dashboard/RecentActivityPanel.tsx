import { ArrowRight, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui';

export function RecentActivityPanel() {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader
        action={<Badge variant="neutral">Persistence Planned</Badge>}
      >
        <CardTitle className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#3B82F6]" />
          <span>Recent Analysis Activity</span>
        </CardTitle>
        <CardDescription>
          Auditable record of completed queries and generated spatial evidence.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 flex items-center">
        <EmptyState
          className="w-full"
          icon={<History className="h-5 w-5" />}
          title="No persistent analysis history yet"
          description="Persistent history storage (PostgreSQL + PostGIS) is planned in the system blueprint and not yet connected to a backend history API. Completed runs will appear here once persistence is enabled."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link to="/analysis">
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Run Scene Classification
                </Button>
              </Link>
              <Link to="/history">
                <Button variant="outline" size="sm">
                  View History Module
                </Button>
              </Link>
            </div>
          }
        />
      </CardContent>
    </Card>
  );
}
