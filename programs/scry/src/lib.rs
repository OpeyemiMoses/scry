use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF");

pub const PROGRAM_SCHEMA_VERSION: u16 = 1;

#[program]
pub mod scry {
    use super::*;

    /// 0a. Initialize singleton ProtocolConfig PDA governing authorized evaluators, reviewers, issuers, and escrow circuit breaker
    pub fn initialize_protocol(
        ctx: Context<InitializeProtocol>,
        evaluator_authority: Pubkey,
        reviewer_authority: Pubkey,
        credential_issuer: Pubkey,
        bounty_escrow_enabled: bool,
    ) -> Result<()> {
        let clock = Clock::get()?;
        let config = &mut ctx.accounts.protocol_config;
        config.admin = ctx.accounts.admin.key();
        config.evaluator_authority = evaluator_authority;
        config.reviewer_authority = reviewer_authority;
        config.credential_issuer = credential_issuer;
        config.bounty_escrow_enabled = bounty_escrow_enabled;
        config.schema_version = PROGRAM_SCHEMA_VERSION;
        config.created_at = clock.unix_timestamp;
        config.updated_at = clock.unix_timestamp;
        config.bump = ctx.bumps.protocol_config;

        emit!(ProtocolConfigUpdated {
            config: config.key(),
            admin: config.admin,
            evaluator_authority,
            reviewer_authority,
            credential_issuer,
            bounty_escrow_enabled,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 0b. Update ProtocolConfig authorities or toggle bounty escrow circuit breaker (admin only)
    pub fn update_protocol_config(
        ctx: Context<UpdateProtocolConfig>,
        new_admin: Pubkey,
        evaluator_authority: Pubkey,
        reviewer_authority: Pubkey,
        credential_issuer: Pubkey,
        bounty_escrow_enabled: bool,
    ) -> Result<()> {
        let config = &mut ctx.accounts.protocol_config;
        require!(config.admin == ctx.accounts.admin.key(), ScryError::Unauthorized);

        let clock = Clock::get()?;
        config.admin = new_admin;
        config.evaluator_authority = evaluator_authority;
        config.reviewer_authority = reviewer_authority;
        config.credential_issuer = credential_issuer;
        config.bounty_escrow_enabled = bounty_escrow_enabled;
        config.updated_at = clock.unix_timestamp;

        emit!(ProtocolConfigUpdated {
            config: config.key(),
            admin: config.admin,
            evaluator_authority,
            reviewer_authority,
            credential_issuer,
            bounty_escrow_enabled,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 1. Initialize researcher identity PDA tied to signer wallet
    pub fn initialize_researcher(
        ctx: Context<InitializeResearcher>,
        profile_hash: [u8; 32],
        handle_hash: [u8; 32],
    ) -> Result<()> {
        require!(profile_hash != [0u8; 32], ScryError::InvalidHash);
        let clock = Clock::get()?;
        let researcher = &mut ctx.accounts.researcher;
        researcher.authority = ctx.accounts.authority.key();
        researcher.profile_hash = profile_hash;
        researcher.handle_hash = handle_hash;
        researcher.dossier_count = 0;
        researcher.forecast_count = 0;
        researcher.credential_count = 0;
        researcher.schema_version = PROGRAM_SCHEMA_VERSION;
        researcher.created_at = clock.unix_timestamp;
        researcher.updated_at = clock.unix_timestamp;
        researcher.bump = ctx.bumps.researcher;

        emit!(ResearcherInitialized {
            researcher: researcher.key(),
            authority: researcher.authority,
            profile_hash,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 2. Commit an evidence Merkle root snapshot onchain
    pub fn commit_evidence_root(
        ctx: Context<CommitEvidenceRoot>,
        snapshot_id_hash: [u8; 32],
        merkle_root: [u8; 32],
        leaf_count: u32,
        schema_version: u16,
    ) -> Result<()> {
        require!(snapshot_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(merkle_root != [0u8; 32], ScryError::InvalidHash);
        require!(leaf_count > 0, ScryError::InvalidArgument);

        let clock = Clock::get()?;
        let evidence = &mut ctx.accounts.evidence_root;
        evidence.snapshot_id_hash = snapshot_id_hash;
        evidence.author = ctx.accounts.author.key();
        evidence.merkle_root = merkle_root;
        evidence.leaf_count = leaf_count;
        evidence.schema_version = schema_version;
        evidence.created_at = clock.unix_timestamp;
        evidence.bump = ctx.bumps.evidence_root;

        emit!(EvidenceRootCommitted {
            pda: evidence.key(),
            snapshot_id_hash,
            merkle_root,
            leaf_count,
            author: evidence.author,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 3. Register a published dossier commitment (v1) + immutable version record
    pub fn register_dossier(
        ctx: Context<RegisterDossier>,
        dossier_id_hash: [u8; 32],
        record_type: u8,
        evidence_root_hash: [u8; 32],
        content_hash: [u8; 32],
        schema_version: u16,
        visibility: u8,
    ) -> Result<()> {
        require!(dossier_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(evidence_root_hash != [0u8; 32], ScryError::InvalidHash);
        require!(content_hash != [0u8; 32], ScryError::InvalidHash);
        require!(visibility <= 2, ScryError::InvalidArgument);

        let clock = Clock::get()?;
        let dossier = &mut ctx.accounts.dossier;
        dossier.dossier_id_hash = dossier_id_hash;
        dossier.author = ctx.accounts.author.key();
        dossier.record_type = record_type;
        dossier.latest_version = 1;
        dossier.evidence_root_hash = evidence_root_hash;
        dossier.content_hash = content_hash;
        dossier.schema_version = schema_version;
        dossier.visibility = visibility;
        dossier.created_at = clock.unix_timestamp;
        dossier.updated_at = clock.unix_timestamp;
        dossier.bump = ctx.bumps.dossier;

        let version_acc = &mut ctx.accounts.dossier_version;
        version_acc.dossier_id_hash = dossier_id_hash;
        version_acc.version = 1;
        version_acc.author = ctx.accounts.author.key();
        version_acc.content_hash = content_hash;
        version_acc.evidence_root_hash = evidence_root_hash;
        version_acc.previous_content_hash = [0u8; 32];
        version_acc.created_at = clock.unix_timestamp;
        version_acc.bump = ctx.bumps.dossier_version;

        emit!(DossierRegistered {
            pda: dossier.key(),
            dossier_id_hash,
            author: dossier.author,
            version: 1,
            content_hash,
            evidence_root_hash,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 4. Append a new dossier version (original version remains immutable onchain)
    pub fn register_dossier_version(
        ctx: Context<RegisterDossierVersion>,
        dossier_id_hash: [u8; 32],
        new_version: u32,
        new_content_hash: [u8; 32],
        new_evidence_root_hash: [u8; 32],
    ) -> Result<()> {
        let dossier = &mut ctx.accounts.dossier;
        require!(dossier.author == ctx.accounts.author.key(), ScryError::Unauthorized);
        let expected_version = dossier
            .latest_version
            .checked_add(1)
            .ok_or(ScryError::ArithmeticOverflow)?;
        require!(new_version == expected_version, ScryError::InvalidVersion);
        require!(new_content_hash != [0u8; 32], ScryError::InvalidHash);
        require!(new_evidence_root_hash != [0u8; 32], ScryError::InvalidHash);

        let clock = Clock::get()?;
        let prev_hash = dossier.content_hash;

        dossier.latest_version = new_version;
        dossier.content_hash = new_content_hash;
        dossier.evidence_root_hash = new_evidence_root_hash;
        dossier.updated_at = clock.unix_timestamp;

        let version_acc = &mut ctx.accounts.dossier_version;
        version_acc.dossier_id_hash = dossier_id_hash;
        version_acc.version = new_version;
        version_acc.author = ctx.accounts.author.key();
        version_acc.content_hash = new_content_hash;
        version_acc.evidence_root_hash = new_evidence_root_hash;
        version_acc.previous_content_hash = prev_hash;
        version_acc.created_at = clock.unix_timestamp;
        version_acc.bump = ctx.bumps.dossier_version;

        emit!(DossierVersionRegistered {
            dossier_pda: dossier.key(),
            version_pda: version_acc.key(),
            dossier_id_hash,
            version: new_version,
            content_hash: new_content_hash,
            previous_content_hash: prev_hash,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 5. Register a verifiable forecast commitment onchain
    pub fn register_forecast(
        ctx: Context<RegisterForecast>,
        forecast_id_hash: [u8; 32],
        subject_hash: [u8; 32],
        forecast_type: u8,
        content_hash: [u8; 32],
        evidence_root_hash: [u8; 32],
        resolution_condition_hash: [u8; 32],
        resolution_timestamp: i64,
        schema_version: u16,
    ) -> Result<()> {
        require!(forecast_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(content_hash != [0u8; 32], ScryError::InvalidHash);
        require!(evidence_root_hash != [0u8; 32], ScryError::InvalidHash);

        let clock = Clock::get()?;
        let forecast = &mut ctx.accounts.forecast;
        forecast.forecast_id_hash = forecast_id_hash;
        forecast.author = ctx.accounts.author.key();
        forecast.subject_hash = subject_hash;
        forecast.forecast_type = forecast_type;
        forecast.content_hash = content_hash;
        forecast.evidence_root_hash = evidence_root_hash;
        forecast.resolution_condition_hash = resolution_condition_hash;
        forecast.resolution_timestamp = resolution_timestamp;
        forecast.schema_version = schema_version;
        forecast.is_resolved = false;
        forecast.created_at = clock.unix_timestamp;
        forecast.bump = ctx.bumps.forecast;

        emit!(ForecastRegistered {
            pda: forecast.key(),
            forecast_id_hash,
            author: forecast.author,
            forecast_type,
            content_hash,
            evidence_root_hash,
            resolution_timestamp,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 6. Commit an evaluated forecast outcome onchain (authorized evaluator only, after resolution timestamp)
    pub fn commit_outcome(
        ctx: Context<CommitOutcome>,
        forecast_id_hash: [u8; 32],
        outcome_hash: [u8; 32],
        evidence_reference_hash: [u8; 32],
        evaluator_version: u16,
        result_category: u8,
    ) -> Result<()> {
        let config = &ctx.accounts.protocol_config;
        let signer = ctx.accounts.evaluator.key();
        require!(
            signer == config.evaluator_authority || signer == config.admin,
            ScryError::Unauthorized
        );
        require!(outcome_hash != [0u8; 32], ScryError::InvalidHash);
        require!(evidence_reference_hash != [0u8; 32], ScryError::InvalidHash);
        require!(result_category <= 7, ScryError::InvalidArgument);

        let forecast = &mut ctx.accounts.forecast;
        require!(!forecast.is_resolved, ScryError::AlreadyResolved);

        let clock = Clock::get()?;
        require!(
            clock.unix_timestamp >= forecast.resolution_timestamp,
            ScryError::ResolutionNotReached
        );
        forecast.is_resolved = true;

        let outcome = &mut ctx.accounts.outcome;
        outcome.forecast_id_hash = forecast_id_hash;
        outcome.outcome_hash = outcome_hash;
        outcome.evidence_reference_hash = evidence_reference_hash;
        outcome.evaluator_version = evaluator_version;
        outcome.result_category = result_category;
        outcome.evaluator = signer;
        outcome.resolved_at = clock.unix_timestamp;
        outcome.bump = ctx.bumps.outcome;

        emit!(OutcomeCommitted {
            pda: outcome.key(),
            forecast_id_hash,
            outcome_hash,
            result_category,
            evaluator_version,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 7. Register a performance / reputation credential onchain (authorized issuer only)
    pub fn register_credential(
        ctx: Context<RegisterCredential>,
        credential_id_hash: [u8; 32],
        credential_type: u8,
        metadata_hash: [u8; 32],
        score_bps: u32,
        sample_size: u32,
    ) -> Result<()> {
        let config = &ctx.accounts.protocol_config;
        let signer = ctx.accounts.issuer.key();
        require!(
            signer == config.credential_issuer || signer == config.admin,
            ScryError::Unauthorized
        );
        require!(credential_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(metadata_hash != [0u8; 32], ScryError::InvalidHash);

        let clock = Clock::get()?;
        let cred = &mut ctx.accounts.credential;
        cred.credential_id_hash = credential_id_hash;
        cred.researcher = ctx.accounts.researcher.key();
        cred.issuer = signer;
        cred.credential_type = credential_type;
        cred.metadata_hash = metadata_hash;
        cred.score_bps = score_bps;
        cred.sample_size = sample_size;
        cred.issued_at = clock.unix_timestamp;
        cred.bump = ctx.bumps.credential;

        emit!(CredentialRegistered {
            pda: cred.key(),
            researcher: cred.researcher,
            credential_id_hash,
            score_bps,
            sample_size,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 8. Open a public dispute against any committed record
    pub fn open_dispute(
        ctx: Context<OpenDispute>,
        record_id_hash: [u8; 32],
        record_type: u8,
        reason_hash: [u8; 32],
    ) -> Result<()> {
        require!(record_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(reason_hash != [0u8; 32], ScryError::InvalidHash);

        let clock = Clock::get()?;
        let dispute = &mut ctx.accounts.dispute;
        dispute.record_id_hash = record_id_hash;
        dispute.record_type = record_type;
        dispute.challenger = ctx.accounts.challenger.key();
        dispute.reason_hash = reason_hash;
        dispute.status = 0; // 0 = Open, 1 = Upheld, 2 = Rejected
        dispute.resolution_hash = [0u8; 32];
        dispute.reviewer = Pubkey::default();
        dispute.opened_at = clock.unix_timestamp;
        dispute.resolved_at = 0;
        dispute.bump = ctx.bumps.dispute;

        emit!(DisputeOpened {
            pda: dispute.key(),
            record_id_hash,
            challenger: dispute.challenger,
            reason_hash,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 9. Resolve an open dispute with immutable resolution hash (authorized reviewer only)
    pub fn resolve_dispute(
        ctx: Context<ResolveDispute>,
        status: u8,
        resolution_hash: [u8; 32],
    ) -> Result<()> {
        let config = &ctx.accounts.protocol_config;
        let signer = ctx.accounts.reviewer.key();
        require!(
            signer == config.reviewer_authority || signer == config.admin,
            ScryError::Unauthorized
        );
        require!(status == 1 || status == 2, ScryError::InvalidArgument);
        require!(resolution_hash != [0u8; 32], ScryError::InvalidHash);

        let dispute = &mut ctx.accounts.dispute;
        require!(dispute.status == 0, ScryError::AlreadyResolved);

        let clock = Clock::get()?;
        dispute.status = status;
        dispute.resolution_hash = resolution_hash;
        dispute.reviewer = signer;
        dispute.resolved_at = clock.unix_timestamp;

        emit!(DisputeResolved {
            pda: dispute.key(),
            record_id_hash: dispute.record_id_hash,
            status,
            resolution_hash,
            reviewer: dispute.reviewer,
            timestamp: clock.unix_timestamp,
        });
        Ok(())
    }

    /// 10. Create a research bounty PDA
    pub fn create_bounty(
        ctx: Context<CreateBounty>,
        bounty_id_hash: [u8; 32],
        spec_hash: [u8; 32],
        reward_lamports: u64,
        deadline_timestamp: i64,
    ) -> Result<()> {
        require!(bounty_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(spec_hash != [0u8; 32], ScryError::InvalidHash);
        require!(reward_lamports > 0, ScryError::InvalidAmount);

        let clock = Clock::get()?;
        require!(deadline_timestamp > clock.unix_timestamp, ScryError::InvalidDeadline);

        let bounty = &mut ctx.accounts.bounty;
        bounty.bounty_id_hash = bounty_id_hash;
        bounty.creator = ctx.accounts.creator.key();
        bounty.spec_hash = spec_hash;
        bounty.reward_lamports = reward_lamports;
        bounty.funded_lamports = 0;
        bounty.deadline_timestamp = deadline_timestamp;
        bounty.status = 0; // 0 = Open, 1 = Funded, 2 = Released, 3 = Refunded
        bounty.recipient = Pubkey::default();
        bounty.created_at = clock.unix_timestamp;
        bounty.bump = ctx.bumps.bounty;
        bounty.vault_bump = ctx.bumps.bounty_vault;

        emit!(BountyCreated {
            pda: bounty.key(),
            bounty_id_hash,
            creator: bounty.creator,
            reward_lamports,
            deadline_timestamp,
        });
        Ok(())
    }

    /// 11. Fund a research bounty escrow vault with SOL (guarded by escrow circuit breaker, deadline, rent minimum, and cap)
    pub fn fund_bounty(ctx: Context<FundBounty>, amount_lamports: u64) -> Result<()> {
        require!(
            ctx.accounts.protocol_config.bounty_escrow_enabled,
            ScryError::EscrowPaused
        );
        require!(amount_lamports > 0, ScryError::InvalidAmount);
        let bounty = &mut ctx.accounts.bounty;
        require!(bounty.status == 0 || bounty.status == 1, ScryError::InvalidBountyState);

        let clock = Clock::get()?;
        require!(clock.unix_timestamp < bounty.deadline_timestamp, ScryError::DeadlinePassed);

        let rent_min = Rent::get()?.minimum_balance(0);
        if ctx.accounts.bounty_vault.lamports() == 0 {
            require!(amount_lamports >= rent_min, ScryError::BelowRentMinimum);
        }

        let new_funded = bounty
            .funded_lamports
            .checked_add(amount_lamports)
            .ok_or(ScryError::ArithmeticOverflow)?;
        require!(new_funded <= bounty.reward_lamports, ScryError::OverfundedBounty);

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.funder.to_account_info(),
                to: ctx.accounts.bounty_vault.to_account_info(),
            },
        );
        system_program::transfer(cpi_ctx, amount_lamports)?;

        bounty.funded_lamports = new_funded;
        if bounty.funded_lamports >= bounty.reward_lamports {
            bounty.status = 1; // Funded
        }

        emit!(BountyFunded {
            pda: bounty.key(),
            bounty_id_hash: bounty.bounty_id_hash,
            funder: ctx.accounts.funder.key(),
            amount_lamports,
            total_funded: bounty.funded_lamports,
        });
        Ok(())
    }

    /// 12. Release escrowed bounty reward to accepted researcher (guarded by escrow circuit breaker and vault solvency)
    pub fn release_bounty(ctx: Context<ReleaseBounty>) -> Result<()> {
        require!(
            ctx.accounts.protocol_config.bounty_escrow_enabled,
            ScryError::EscrowPaused
        );
        let bounty = &mut ctx.accounts.bounty;
        require!(bounty.creator == ctx.accounts.creator.key(), ScryError::Unauthorized);
        require!(bounty.status == 1, ScryError::InvalidBountyState);
        let amount = bounty.funded_lamports;
        require!(amount > 0, ScryError::InvalidAmount);
        require!(
            ctx.accounts.bounty_vault.lamports() >= amount,
            ScryError::InsufficientVaultBalance
        );

        let bounty_id_hash = bounty.bounty_id_hash;
        let vault_bump = bounty.vault_bump;
        let seeds: &[&[u8]] = &[b"bounty_vault", bounty_id_hash.as_ref(), &[vault_bump]];
        let signer_seeds = &[seeds];

        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.bounty_vault.to_account_info(),
                to: ctx.accounts.recipient.to_account_info(),
            },
            signer_seeds,
        );
        system_program::transfer(cpi_ctx, amount)?;

        bounty.status = 2; // Released
        bounty.recipient = ctx.accounts.recipient.key();
        bounty.funded_lamports = 0;

        emit!(BountyReleased {
            pda: bounty.key(),
            bounty_id_hash,
            recipient: bounty.recipient,
            amount_lamports: amount,
        });
        Ok(())
    }

    /// 13. Refund escrowed bounty back to creator after deadline (always available even when escrow is paused)
    pub fn refund_bounty(ctx: Context<RefundBounty>) -> Result<()> {
        let bounty = &mut ctx.accounts.bounty;
        require!(bounty.creator == ctx.accounts.creator.key(), ScryError::Unauthorized);
        require!(bounty.status == 0 || bounty.status == 1, ScryError::InvalidBountyState);
        let clock = Clock::get()?;
        require!(clock.unix_timestamp >= bounty.deadline_timestamp, ScryError::DeadlineNotReached);

        let amount = bounty.funded_lamports;
        if amount > 0 {
            require!(
                ctx.accounts.bounty_vault.lamports() >= amount,
                ScryError::InsufficientVaultBalance
            );
            let bounty_id_hash = bounty.bounty_id_hash;
            let vault_bump = bounty.vault_bump;
            let seeds: &[&[u8]] = &[b"bounty_vault", bounty_id_hash.as_ref(), &[vault_bump]];
            let signer_seeds = &[seeds];

            let cpi_ctx = CpiContext::new_with_signer(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.bounty_vault.to_account_info(),
                    to: ctx.accounts.creator.to_account_info(),
                },
                signer_seeds,
            );
            system_program::transfer(cpi_ctx, amount)?;
        }

        bounty.status = 3; // Refunded
        bounty.funded_lamports = 0;

        emit!(BountyRefunded {
            pda: bounty.key(),
            bounty_id_hash: bounty.bounty_id_hash,
            creator: bounty.creator,
            amount_lamports: amount,
        });
        Ok(())
    }

    /// 14. Pay researcher subscription onchain and emit immutable receipt PDA
    pub fn pay_subscription(
        ctx: Context<PaySubscription>,
        plan_id_hash: [u8; 32],
        amount_lamports: u64,
        period_end_timestamp: i64,
        nonce: u64,
    ) -> Result<()> {
        require!(plan_id_hash != [0u8; 32], ScryError::InvalidHash);
        require!(amount_lamports > 0, ScryError::InvalidAmount);

        let clock = Clock::get()?;
        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.subscriber.to_account_info(),
                to: ctx.accounts.creator.to_account_info(),
            },
        );
        system_program::transfer(cpi_ctx, amount_lamports)?;

        let receipt = &mut ctx.accounts.subscription_receipt;
        receipt.subscriber = ctx.accounts.subscriber.key();
        receipt.creator = ctx.accounts.creator.key();
        receipt.plan_id_hash = plan_id_hash;
        receipt.amount_lamports = amount_lamports;
        receipt.paid_at = clock.unix_timestamp;
        receipt.period_end_timestamp = period_end_timestamp;
        receipt.nonce = nonce;
        receipt.bump = ctx.bumps.subscription_receipt;

        emit!(SubscriptionPaid {
            pda: receipt.key(),
            subscriber: receipt.subscriber,
            creator: receipt.creator,
            plan_id_hash,
            amount_lamports,
            period_end_timestamp,
        });
        Ok(())
    }
}

// ============================= ACCOUNTS =============================

#[derive(Accounts)]
pub struct InitializeResearcher<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + ResearcherAccount::INIT_SPACE,
        seeds = [b"researcher", authority.key().as_ref()],
        bump
    )]
    pub researcher: Account<'info, ResearcherAccount>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(snapshot_id_hash: [u8; 32])]
pub struct CommitEvidenceRoot<'info> {
    #[account(
        init,
        payer = author,
        space = 8 + EvidenceRootAccount::INIT_SPACE,
        seeds = [b"evidence", snapshot_id_hash.as_ref()],
        bump
    )]
    pub evidence_root: Account<'info, EvidenceRootAccount>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(dossier_id_hash: [u8; 32])]
pub struct RegisterDossier<'info> {
    #[account(
        init,
        payer = author,
        space = 8 + DossierAccount::INIT_SPACE,
        seeds = [b"dossier", dossier_id_hash.as_ref()],
        bump
    )]
    pub dossier: Account<'info, DossierAccount>,
    #[account(
        init,
        payer = author,
        space = 8 + DossierVersionAccount::INIT_SPACE,
        seeds = [b"dossier_version", dossier_id_hash.as_ref(), &1u32.to_le_bytes()],
        bump
    )]
    pub dossier_version: Account<'info, DossierVersionAccount>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(dossier_id_hash: [u8; 32], new_version: u32)]
pub struct RegisterDossierVersion<'info> {
    #[account(
        mut,
        seeds = [b"dossier", dossier_id_hash.as_ref()],
        bump = dossier.bump
    )]
    pub dossier: Account<'info, DossierAccount>,
    #[account(
        init,
        payer = author,
        space = 8 + DossierVersionAccount::INIT_SPACE,
        seeds = [b"dossier_version", dossier_id_hash.as_ref(), &new_version.to_le_bytes()],
        bump
    )]
    pub dossier_version: Account<'info, DossierVersionAccount>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(forecast_id_hash: [u8; 32])]
pub struct RegisterForecast<'info> {
    #[account(
        init,
        payer = author,
        space = 8 + ForecastAccount::INIT_SPACE,
        seeds = [b"forecast", forecast_id_hash.as_ref()],
        bump
    )]
    pub forecast: Account<'info, ForecastAccount>,
    #[account(mut)]
    pub author: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct InitializeProtocol<'info> {
    #[account(
        init,
        payer = admin,
        space = 8 + ProtocolConfig::INIT_SPACE,
        seeds = [b"protocol_config"],
        bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateProtocolConfig<'info> {
    #[account(
        mut,
        seeds = [b"protocol_config"],
        bump = protocol_config.bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(forecast_id_hash: [u8; 32])]
pub struct CommitOutcome<'info> {
    #[account(
        seeds = [b"protocol_config"],
        bump = protocol_config.bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [b"forecast", forecast_id_hash.as_ref()],
        bump = forecast.bump
    )]
    pub forecast: Account<'info, ForecastAccount>,
    #[account(
        init,
        payer = evaluator,
        space = 8 + OutcomeAccount::INIT_SPACE,
        seeds = [b"outcome", forecast_id_hash.as_ref()],
        bump
    )]
    pub outcome: Account<'info, OutcomeAccount>,
    #[account(mut)]
    pub evaluator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(credential_id_hash: [u8; 32])]
pub struct RegisterCredential<'info> {
    #[account(
        seeds = [b"protocol_config"],
        bump = protocol_config.bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    /// CHECK: Researcher wallet receiving credential
    pub researcher: UncheckedAccount<'info>,
    #[account(
        init,
        payer = issuer,
        space = 8 + CredentialAccount::INIT_SPACE,
        seeds = [b"credential", researcher.key().as_ref(), credential_id_hash.as_ref()],
        bump
    )]
    pub credential: Account<'info, CredentialAccount>,
    #[account(mut)]
    pub issuer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(record_id_hash: [u8; 32])]
pub struct OpenDispute<'info> {
    #[account(
        init,
        payer = challenger,
        space = 8 + DisputeAccount::INIT_SPACE,
        seeds = [b"dispute", record_id_hash.as_ref(), challenger.key().as_ref()],
        bump
    )]
    pub dispute: Account<'info, DisputeAccount>,
    #[account(mut)]
    pub challenger: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ResolveDispute<'info> {
    #[account(
        seeds = [b"protocol_config"],
        bump = protocol_config.bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [b"dispute", dispute.record_id_hash.as_ref(), dispute.challenger.as_ref()],
        bump = dispute.bump
    )]
    pub dispute: Account<'info, DisputeAccount>,
    pub reviewer: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(bounty_id_hash: [u8; 32])]
pub struct CreateBounty<'info> {
    #[account(
        init,
        payer = creator,
        space = 8 + BountyAccount::INIT_SPACE,
        seeds = [b"bounty", bounty_id_hash.as_ref()],
        bump
    )]
    pub bounty: Account<'info, BountyAccount>,
    /// CHECK: PDA escrow vault holding SOL lamports only
    #[account(
        mut,
        seeds = [b"bounty_vault", bounty_id_hash.as_ref()],
        bump
    )]
    pub bounty_vault: SystemAccount<'info>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct FundBounty<'info> {
    #[account(
        seeds = [b"protocol_config"],
        bump = protocol_config.bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [b"bounty", bounty.bounty_id_hash.as_ref()],
        bump = bounty.bump
    )]
    pub bounty: Account<'info, BountyAccount>,
    #[account(
        mut,
        seeds = [b"bounty_vault", bounty.bounty_id_hash.as_ref()],
        bump = bounty.vault_bump
    )]
    pub bounty_vault: SystemAccount<'info>,
    #[account(mut)]
    pub funder: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ReleaseBounty<'info> {
    #[account(
        seeds = [b"protocol_config"],
        bump = protocol_config.bump
    )]
    pub protocol_config: Account<'info, ProtocolConfig>,
    #[account(
        mut,
        seeds = [b"bounty", bounty.bounty_id_hash.as_ref()],
        bump = bounty.bump
    )]
    pub bounty: Account<'info, BountyAccount>,
    #[account(
        mut,
        seeds = [b"bounty_vault", bounty.bounty_id_hash.as_ref()],
        bump = bounty.vault_bump
    )]
    pub bounty_vault: SystemAccount<'info>,
    /// CHECK: Recipient wallet of bounty payout
    #[account(mut)]
    pub recipient: SystemAccount<'info>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RefundBounty<'info> {
    #[account(
        mut,
        seeds = [b"bounty", bounty.bounty_id_hash.as_ref()],
        bump = bounty.bump
    )]
    pub bounty: Account<'info, BountyAccount>,
    #[account(
        mut,
        seeds = [b"bounty_vault", bounty.bounty_id_hash.as_ref()],
        bump = bounty.vault_bump
    )]
    pub bounty_vault: SystemAccount<'info>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(plan_id_hash: [u8; 32], amount_lamports: u64, period_end_timestamp: i64, nonce: u64)]
pub struct PaySubscription<'info> {
    #[account(
        init,
        payer = subscriber,
        space = 8 + SubscriptionReceiptAccount::INIT_SPACE,
        seeds = [b"subscription", subscriber.key().as_ref(), creator.key().as_ref(), &nonce.to_le_bytes()],
        bump
    )]
    pub subscription_receipt: Account<'info, SubscriptionReceiptAccount>,
    /// CHECK: Creator wallet receiving subscription SOL
    #[account(mut)]
    pub creator: SystemAccount<'info>,
    #[account(mut)]
    pub subscriber: Signer<'info>,
    pub system_program: Program<'info, System>,
}

// ============================= STATE =============================

#[account]
#[derive(InitSpace)]
pub struct ProtocolConfig {
    pub admin: Pubkey,
    pub evaluator_authority: Pubkey,
    pub reviewer_authority: Pubkey,
    pub credential_issuer: Pubkey,
    pub bounty_escrow_enabled: bool,
    pub schema_version: u16,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct ResearcherAccount {
    pub authority: Pubkey,
    pub profile_hash: [u8; 32],
    pub handle_hash: [u8; 32],
    pub dossier_count: u64,
    pub forecast_count: u64,
    pub credential_count: u32,
    pub schema_version: u16,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct EvidenceRootAccount {
    pub snapshot_id_hash: [u8; 32],
    pub author: Pubkey,
    pub merkle_root: [u8; 32],
    pub leaf_count: u32,
    pub schema_version: u16,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct DossierAccount {
    pub dossier_id_hash: [u8; 32],
    pub author: Pubkey,
    pub record_type: u8,
    pub latest_version: u32,
    pub evidence_root_hash: [u8; 32],
    pub content_hash: [u8; 32],
    pub schema_version: u16,
    pub visibility: u8,
    pub created_at: i64,
    pub updated_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct DossierVersionAccount {
    pub dossier_id_hash: [u8; 32],
    pub version: u32,
    pub author: Pubkey,
    pub content_hash: [u8; 32],
    pub evidence_root_hash: [u8; 32],
    pub previous_content_hash: [u8; 32],
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct ForecastAccount {
    pub forecast_id_hash: [u8; 32],
    pub author: Pubkey,
    pub subject_hash: [u8; 32],
    pub forecast_type: u8,
    pub content_hash: [u8; 32],
    pub evidence_root_hash: [u8; 32],
    pub resolution_condition_hash: [u8; 32],
    pub resolution_timestamp: i64,
    pub schema_version: u16,
    pub is_resolved: bool,
    pub created_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct OutcomeAccount {
    pub forecast_id_hash: [u8; 32],
    pub outcome_hash: [u8; 32],
    pub evidence_reference_hash: [u8; 32],
    pub evaluator_version: u16,
    pub result_category: u8,
    pub evaluator: Pubkey,
    pub resolved_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct CredentialAccount {
    pub credential_id_hash: [u8; 32],
    pub researcher: Pubkey,
    pub issuer: Pubkey,
    pub credential_type: u8,
    pub metadata_hash: [u8; 32],
    pub score_bps: u32,
    pub sample_size: u32,
    pub issued_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct DisputeAccount {
    pub record_id_hash: [u8; 32],
    pub record_type: u8,
    pub challenger: Pubkey,
    pub reason_hash: [u8; 32],
    pub status: u8,
    pub resolution_hash: [u8; 32],
    pub reviewer: Pubkey,
    pub opened_at: i64,
    pub resolved_at: i64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct BountyAccount {
    pub bounty_id_hash: [u8; 32],
    pub creator: Pubkey,
    pub spec_hash: [u8; 32],
    pub reward_lamports: u64,
    pub funded_lamports: u64,
    pub deadline_timestamp: i64,
    pub status: u8,
    pub recipient: Pubkey,
    pub created_at: i64,
    pub bump: u8,
    pub vault_bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct SubscriptionReceiptAccount {
    pub subscriber: Pubkey,
    pub creator: Pubkey,
    pub plan_id_hash: [u8; 32],
    pub amount_lamports: u64,
    pub paid_at: i64,
    pub period_end_timestamp: i64,
    pub nonce: u64,
    pub bump: u8,
}

// ============================= EVENTS =============================

#[event]
pub struct ProtocolConfigUpdated {
    pub config: Pubkey,
    pub admin: Pubkey,
    pub evaluator_authority: Pubkey,
    pub reviewer_authority: Pubkey,
    pub credential_issuer: Pubkey,
    pub bounty_escrow_enabled: bool,
    pub timestamp: i64,
}

#[event]
pub struct ResearcherInitialized {
    pub researcher: Pubkey,
    pub authority: Pubkey,
    pub profile_hash: [u8; 32],
    pub timestamp: i64,
}

#[event]
pub struct EvidenceRootCommitted {
    pub pda: Pubkey,
    pub snapshot_id_hash: [u8; 32],
    pub merkle_root: [u8; 32],
    pub leaf_count: u32,
    pub author: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct DossierRegistered {
    pub pda: Pubkey,
    pub dossier_id_hash: [u8; 32],
    pub author: Pubkey,
    pub version: u32,
    pub content_hash: [u8; 32],
    pub evidence_root_hash: [u8; 32],
    pub timestamp: i64,
}

#[event]
pub struct DossierVersionRegistered {
    pub dossier_pda: Pubkey,
    pub version_pda: Pubkey,
    pub dossier_id_hash: [u8; 32],
    pub version: u32,
    pub content_hash: [u8; 32],
    pub previous_content_hash: [u8; 32],
    pub timestamp: i64,
}

#[event]
pub struct ForecastRegistered {
    pub pda: Pubkey,
    pub forecast_id_hash: [u8; 32],
    pub author: Pubkey,
    pub forecast_type: u8,
    pub content_hash: [u8; 32],
    pub evidence_root_hash: [u8; 32],
    pub resolution_timestamp: i64,
    pub timestamp: i64,
}

#[event]
pub struct OutcomeCommitted {
    pub pda: Pubkey,
    pub forecast_id_hash: [u8; 32],
    pub outcome_hash: [u8; 32],
    pub result_category: u8,
    pub evaluator_version: u16,
    pub timestamp: i64,
}

#[event]
pub struct CredentialRegistered {
    pub pda: Pubkey,
    pub researcher: Pubkey,
    pub credential_id_hash: [u8; 32],
    pub score_bps: u32,
    pub sample_size: u32,
    pub timestamp: i64,
}

#[event]
pub struct DisputeOpened {
    pub pda: Pubkey,
    pub record_id_hash: [u8; 32],
    pub challenger: Pubkey,
    pub reason_hash: [u8; 32],
    pub timestamp: i64,
}

#[event]
pub struct DisputeResolved {
    pub pda: Pubkey,
    pub record_id_hash: [u8; 32],
    pub status: u8,
    pub resolution_hash: [u8; 32],
    pub reviewer: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct BountyCreated {
    pub pda: Pubkey,
    pub bounty_id_hash: [u8; 32],
    pub creator: Pubkey,
    pub reward_lamports: u64,
    pub deadline_timestamp: i64,
}

#[event]
pub struct BountyFunded {
    pub pda: Pubkey,
    pub bounty_id_hash: [u8; 32],
    pub funder: Pubkey,
    pub amount_lamports: u64,
    pub total_funded: u64,
}

#[event]
pub struct BountyReleased {
    pub pda: Pubkey,
    pub bounty_id_hash: [u8; 32],
    pub recipient: Pubkey,
    pub amount_lamports: u64,
}

#[event]
pub struct BountyRefunded {
    pub pda: Pubkey,
    pub bounty_id_hash: [u8; 32],
    pub creator: Pubkey,
    pub amount_lamports: u64,
}

#[event]
pub struct SubscriptionPaid {
    pub pda: Pubkey,
    pub subscriber: Pubkey,
    pub creator: Pubkey,
    pub plan_id_hash: [u8; 32],
    pub amount_lamports: u64,
    pub period_end_timestamp: i64,
}

// ============================= ERRORS =============================

#[error_code]
pub enum ScryError {
    #[msg("Hash must not be all zeros")]
    InvalidHash,
    #[msg("Invalid argument provided")]
    InvalidArgument,
    #[msg("Unauthorized signer for this account")]
    Unauthorized,
    #[msg("Invalid sequential version number")]
    InvalidVersion,
    #[msg("Arithmetic overflow")]
    ArithmeticOverflow,
    #[msg("Record has already been resolved")]
    AlreadyResolved,
    #[msg("Amount must be greater than zero")]
    InvalidAmount,
    #[msg("Bounty deadline must be in the future")]
    InvalidDeadline,
    #[msg("Invalid bounty state transition")]
    InvalidBountyState,
    #[msg("Bounty deadline has not been reached yet")]
    DeadlineNotReached,
    #[msg("Forecast resolution timestamp has not been reached yet")]
    ResolutionNotReached,
    #[msg("Bounty escrow is currently paused by protocol configuration")]
    EscrowPaused,
    #[msg("Bounty deadline has already passed")]
    DeadlinePassed,
    #[msg("Initial escrow deposit must meet Solana rent-exempt minimum")]
    BelowRentMinimum,
    #[msg("Deposit would exceed declared bounty reward amount")]
    OverfundedBounty,
    #[msg("Escrow vault balance is insufficient for payout")]
    InsufficientVaultBalance,
}
