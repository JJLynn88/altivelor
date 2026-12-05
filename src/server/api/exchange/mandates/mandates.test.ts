import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock('../../../db/client.js', () => ({ db: mocks }));

import getHandler from './GET.js';
import postHandler from './POST.js';
import respondHandler from './respond/POST.js';

function responseMock() {
	return {
		status: vi.fn().mockReturnThis(),
		setHeader: vi.fn(),
		json: vi.fn(),
	} as unknown as Response;
}

describe('private buyer mandates', () => {
	beforeEach(() => vi.clearAllMocks());

	it('does not disclose existing mandates through the public endpoint', async () => {
		const response = responseMock();
		await getHandler({} as Request, response);
		expect(response.json).toHaveBeenCalledWith({ mandates: [], availability: 'unavailable' });
		expect(response.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
	});

	it('creates a pending review mandate with a nonsequential reference', async () => {
		const values = vi.fn().mockResolvedValue([{ insertId: 1 }]);
		mocks.insert.mockReturnValue({ values });
		const response = responseMock();
		await postHandler({ body: {
			aircraftCategory: 'turboprop',
			budgetRange: 'fixture budget',
			purchaseTimeline: 'flexible',
			status: 'active',
			additionalRequirements: 'private fixture',
		} } as Request, response);
		expect(values).toHaveBeenCalledWith(expect.objectContaining({
			status: 'pending_review',
			mandateRef: expect.stringMatching(/^ALT-M-[A-F0-9]{12}$/),
			buyerIdentityProtected: true,
		}));
		expect(response.status).toHaveBeenCalledWith(201);
	});

	it('does not accept responses to guessed legacy mandate identifiers', async () => {
		const response = responseMock();
		await respondHandler({ body: { mandateId: 1 } } as Request, response);
		expect(response.status).toHaveBeenCalledWith(503);
		expect(mocks.insert).not.toHaveBeenCalled();
	});
});
