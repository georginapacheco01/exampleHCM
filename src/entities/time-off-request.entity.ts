import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum TimeOffRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  FAILED = 'FAILED',
}

@Entity('time_off_requests')
@Index(['employeeId', 'locationId'])
@Index(['status'])
export class TimeOffRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string | undefined;

  @Column({ type: 'varchar' })
  employeeId!: string;

  @Column({ type: 'varchar' })
  locationId!: string;

  @Column({ type: 'integer' })
  days!: number;

  @Column({
    type: 'simple-enum',
    enum: TimeOffRequestStatus,
  })
  status: TimeOffRequestStatus | undefined;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date | undefined;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date | undefined;
}
