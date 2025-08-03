
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import * as api from '../../services/api';
import { Task, TaskType, AILinkAnalysis } from '../../types';

const CoinIcon: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${className}`} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
    </svg>
);

const MyTaskRow: React.FC<{ task: Task }> = ({ task }) => {
    const getStatusChip = (status: Task['status']) => {
        const baseClasses = 'px-2 inline-flex text-xs leading-5 font-semibold rounded-full';
        switch (status) {
            case 'active':
                return `${baseClasses} bg-green-200 text-green-800`;
            case 'completed':
                return `${baseClasses} bg-blue-200 text-blue-800`;
            case 'blocked':
                return `${baseClasses} bg-red-200 text-red-800`;
        }
    };
    return (
        <tr className="bg-surface hover:bg-gray-700/50 transition-colors">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-primary">{task.type}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">
                <a href={task.link} target="_blank" rel="noopener noreferrer" className="hover:text-brand-light truncate w-40 block">{task.link}</a>
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-secondary">{task.completedCount} / {task.target}</td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-yellow-400 flex items-center">
                <CoinIcon className="mr-1" /> {task.coinsPerInteraction}
            </td>
            <td className="px-6 py-4 whitespace-nowrap"><span className={getStatusChip(task.status)}>{task.status}</span></td>
            <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-text-secondary">{new Date(task.createdAt).toLocaleDateString()}</td>
        </tr>
    );
};


const DashboardView: React.FC = () => {
    const { user, updateBalance } = useAuth();
    const [myTasks, setMyTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [formError, setFormError] = useState('');
    const [success, setSuccess] = useState('');
    
    // Form state
    const [link, setLink] = useState('');
    const [type, setType] = useState<TaskType>(TaskType.LIKE);
    const [target, setTarget] = useState(10);
    const [coinsPerInteraction, setCoinsPerInteraction] = useState(5);
    
    // AI state
    const [aiAnalysis, setAiAnalysis] = useState<AILinkAnalysis | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [aiError, setAiError] = useState('');


    const fetchMyTasks = useCallback(async () => {
        if (user) {
            try {
                setLoading(true);
                const tasks = await api.getMyTasks(user.id);
                setMyTasks(tasks);
            } catch (err) {
                setFormError('Failed to load your tasks.');
            } finally {
                setLoading(false);
            }
        }
    }, [user]);

    useEffect(() => {
        fetchMyTasks();
    }, [fetchMyTasks]);

    const handleAnalyzeLink = async () => {
        if (!link) return;
        setIsAnalyzing(true);
        setAiError('');
        setAiAnalysis(null);
        try {
            const result = await api.analyzeLinkWithAI(link);
            if (result.isValid) {
                setAiAnalysis(result);
                setType(result.suggestedTaskType);
                setCoinsPerInteraction(result.suggestedReward);
            } else {
                setAiError(result.analysis || 'AI analysis failed: Invalid link.');
                setAiAnalysis(null);
            }
        } catch (err: any) {
            setAiError(err.message || 'An error occurred during AI analysis.');
            setAiAnalysis(null);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError('');
        setSuccess('');
        if (!user) return;
        
        const totalCost = target * coinsPerInteraction;
        if (user.coins < totalCost) {
            setFormError(`Insufficient coins. You need ${totalCost} but only have ${user.coins}.`);
            return;
        }

        try {
            setLoading(true);
            const newTask = await api.createTask(user.id, { link, type, target, coinsPerInteraction });
            setMyTasks(prev => [newTask, ...prev]);
            updateBalance(user.coins - totalCost);
            setSuccess(`Task created successfully! ${totalCost} coins have been deducted.`);
            // Reset form
            setLink('');
            setType(TaskType.LIKE);
            setTarget(10);
            setCoinsPerInteraction(5);
            setAiAnalysis(null);
            setAiError('');
        } catch(err: any) {
            setFormError(err.message || 'Failed to create task.');
        } finally {
            setLoading(false);
        }
    }

    if (!user) return null;

    return (
        <div className="space-y-8">
            <h1 className="text-3xl font-bold text-white">Your Dashboard</h1>

            {/* Create Task Form */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-1 bg-surface p-6 rounded-lg shadow-lg">
                    <h2 className="text-xl font-semibold mb-4 text-white">Create a New Task</h2>
                    <form onSubmit={handleCreateTask} className="space-y-4">
                        <div>
                            <label htmlFor="link" className="block text-sm font-medium text-text-secondary">Content Link</label>
                            <div className="mt-1 flex rounded-md shadow-sm">
                                <input type="url" id="link" value={link} onChange={e => setLink(e.target.value)} required className="flex-1 block w-full bg-gray-800 border border-gray-700 rounded-none rounded-l-md py-2 px-3 text-white focus:outline-none focus:ring-brand-primary focus:border-brand-primary" placeholder="https://..." />
                                <button type="button" onClick={handleAnalyzeLink} disabled={!link || isAnalyzing} className="relative inline-flex items-center space-x-2 px-4 py-2 border border-l-0 border-gray-700 rounded-r-md bg-brand-secondary text-white text-sm font-medium hover:bg-brand-light disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors">
                                    {isAnalyzing ? (
                                        <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5 2a1 1 0 011 1v1h1a1 1 0 010 2H6v1a1 1 0 01-2 0V6H3a1 1 0 010-2h1V3a1 1 0 011-1zm0 10a1 1 0 011 1v1h1a1 1 0 110 2H6v1a1 1 0 11-2 0v-1H3a1 1 0 110-2h1v-1a1 1 0 011-1zM12 2a1 1 0 01.967.744L14.146 7.2 17.256 9a1 1 0 010 1.8l-3.11 1.054-1.178 4.455a1 1 0 01-1.933 0L9.854 11.854 6.744 10.8a1 1 0 010-1.8l3.11-1.054L11.033 2.744A1 1 0 0112 2z" clipRule="evenodd" /></svg>
                                    )}
                                    <span>Analyze</span>
                                </button>
                            </div>
                        </div>

                        {aiError && <p className="text-red-400 text-sm text-center bg-red-900/30 py-2 px-3 rounded-md">{aiError}</p>}
                        {aiAnalysis && (
                            <div className="p-3 bg-gray-800/50 border border-brand-primary/30 rounded-lg space-y-2 animate-fade-in">
                                <h4 className="font-semibold text-sm text-accent">AI Analysis Result</h4>
                                <p className="text-sm text-text-secondary">"{aiAnalysis.analysis}"</p>
                                <div className="flex justify-between items-center text-xs pt-1">
                                    <span className="text-text-secondary">Platform: <span className="font-bold text-white bg-gray-700 px-2 py-1 rounded">{aiAnalysis.platform}</span></span>
                                    <span className="text-text-secondary">Suggested: <span className="font-bold text-white bg-gray-700 px-2 py-1 rounded">{aiAnalysis.suggestedTaskType}</span></span>
                                </div>
                            </div>
                        )}
                        
                        <div>
                            <label htmlFor="type" className="block text-sm font-medium text-text-secondary">Task Type</label>
                            <select id="type" value={type} onChange={e => setType(e.target.value as TaskType)} required className="mt-1 block w-full bg-gray-800 border-gray-700 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-brand-primary focus:border-brand-primary">
                                {Object.values(TaskType).map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                               <label htmlFor="target" className="block text-sm font-medium text-text-secondary">Target</label>
                               <input type="number" id="target" value={target} onChange={e => setTarget(Number(e.target.value))} min="1" required className="mt-1 block w-full bg-gray-800 border-gray-700 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-brand-primary focus:border-brand-primary" />
                           </div>
                           <div>
                               <label htmlFor="coins" className="block text-sm font-medium text-text-secondary">Coins/Action</label>
                               <input type="number" id="coins" value={coinsPerInteraction} onChange={e => setCoinsPerInteraction(Number(e.target.value))} min="1" required className="mt-1 block w-full bg-gray-800 border-gray-700 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-brand-primary focus:border-brand-primary" />
                           </div>
                        </div>
                         <div className="pt-2">
                             <p className="text-sm text-center text-text-secondary">Total Cost: <span className="font-bold text-yellow-400">{target * coinsPerInteraction} Coins</span></p>
                         </div>
                        {formError && <p className="text-red-400 text-sm text-center">{formError}</p>}
                        {success && <p className="text-green-400 text-sm text-center">{success}</p>}
                        <button type="submit" disabled={loading || isAnalyzing} className="w-full bg-brand-primary hover:bg-brand-light text-white font-bold py-2 px-4 rounded-md transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed">
                           {loading ? 'Creating...' : 'Create Task'}
                        </button>
                    </form>
                </div>

                {/* My Tasks Table */}
                <div className="md:col-span-2 bg-surface p-6 rounded-lg shadow-lg">
                     <h2 className="text-xl font-semibold mb-4 text-white">My Tasks History</h2>
                     <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-700">
                            <thead className="bg-gray-800">
                                <tr>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Type</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Link</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Progress</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Reward</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && !myTasks.length ? (
                                    <tr><td colSpan={6} className="text-center py-4 text-text-secondary">Loading your tasks...</td></tr>
                                ) : myTasks.length > 0 ? (
                                    myTasks.map(task => <MyTaskRow key={task.id} task={task} />)
                                ) : (
                                    <tr><td colSpan={6} className="text-center py-4 text-text-secondary">You haven't created any tasks yet.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardView;
