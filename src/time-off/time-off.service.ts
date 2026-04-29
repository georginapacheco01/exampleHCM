import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { HcmService } from '../hcm/hcm.service';
import { Balance } from '../entities/balance.entity';
import {
  TimeOffRequest,
  TimeOffRequestStatus,
} from '../entities/time-off-request.entity';
import { CreateTimeOffRequestDto } from './dto/create-time-off-request.dto';

@Injectable()
export class TimeOffService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly hcmService: HcmService,
    @InjectRepository(TimeOffRequest)
    private readonly timeOffRequestRepository: Repository<TimeOffRequest>,
  ) {}

  async createRequest(dto: CreateTimeOffRequestDto): Promise<TimeOffRequest> {
    const pendingRequest = await this.dataSource.transaction(
      async (manager) => {
        const balanceRepository = manager.getRepository(Balance);
        const requestRepository = manager.getRepository(TimeOffRequest);

        const balance = await balanceRepository.findOne({
          where: {
            employeeId: dto.employeeId,
            locationId: dto.locationId,
          },
        });

        if (!balance || balance.balanceDays < dto.days) {
          throw new Error('Insufficient balance');
        }

        const request = requestRepository.create({
          employeeId: dto.employeeId,
          locationId: dto.locationId,
          days: dto.days,
          status: TimeOffRequestStatus.PENDING,
        });

        return requestRepository.save(request);
      },
    );

    const hcmResult = await this.hcmService.applyTimeOff(
      dto.employeeId,
      dto.locationId ?? '',
      dto.days,
    );

    if (!hcmResult.success) {
      return this.timeOffRequestRepository.save({
        ...pendingRequest,
        status: TimeOffRequestStatus.FAILED,
      });
    }

    return this.dataSource.transaction(async (manager) => {
      const balanceRepository = manager.getRepository(Balance);
      const requestRepository = manager.getRepository(TimeOffRequest);

      const balance = await balanceRepository.findOne({
        where: {
          employeeId: dto.employeeId,
          locationId: dto.locationId,
        },
      });

      if (!balance || balance.balanceDays < dto.days) {
        throw new Error('Insufficient balance');
      }

      balance.balanceDays -= dto.days;
      await balanceRepository.save(balance);

      pendingRequest.status = TimeOffRequestStatus.APPROVED;

      return requestRepository.save(pendingRequest);
    });
  }
}
